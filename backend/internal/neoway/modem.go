package neoway

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"go.bug.st/serial"
	"go.bug.st/serial/enumerator"
)

// Neoway N58 modemining USB identifikatorlari.
const (
	usbVID   = "2949"
	usbPID   = "7401"
	baudRate = 115200
)

var (
	// ErrNoDevice — USB da javob beradigan Neoway AT porti topilmadi.
	ErrNoDevice = errors.New("USB ga ulangan GPS qurilma (Neoway AT porti) topilmadi")
	// ErrBusy — boshqa USB sozlash jarayoni hali tugamagan.
	ErrBusy = errors.New("USB sozlash allaqachon bajarilmoqda")

	mu sync.Mutex

	rdHeaderRe = regexp.MustCompile(`\+FSRDFILE:\s*"?[^,\r\n]*"?,(\d+),`)
	imeiRe     = regexp.MustCompile(`\b(\d{15})\b`)
)

// Port — topilgan Neoway serial port.
type Port struct {
	Name    string `json:"name"`
	Product string `json:"product"`
}

// Result — USB sozlash natijasi.
type Result struct {
	Port       string `json:"port"`
	IMEI       string `json:"imei"`
	Previous   string `json:"previous"`
	Server     string `json:"server"`
	BackupFile string `json:"backup_file,omitempty"`
}

// ListPorts USB dagi Neoway modem portlarini qaytaradi ("AT" nomlilari birinchi).
func ListPorts() ([]Port, error) {
	list, err := enumerator.GetDetailedPortsList()
	if err != nil {
		return nil, err
	}
	ports := []Port{}
	for _, p := range list {
		if !p.IsUSB || !strings.EqualFold(p.VID, usbVID) || !strings.EqualFold(p.PID, usbPID) {
			continue
		}
		ports = append(ports, Port{Name: p.Name, Product: p.Product})
	}
	sort.SliceStable(ports, func(i, j int) bool {
		return isATPort(ports[i]) && !isATPort(ports[j])
	})
	return ports, nil
}

func isATPort(p Port) bool { return strings.Contains(strings.ToUpper(p.Product), " AT") }

// Configure USB ga ulangan trackerga server adresini yozadi: /vkrparam.txt o'qiladi, nusxasi
// backupDir ga saqlanadi, server bloki almashtiriladi, yozilib qayta o'qib tekshiriladi va modem
// qayta yuklanadi. Bir vaqtda faqat bitta jarayon ishlaydi.
func Configure(srv Server, backupDir string, timeout time.Duration) (Result, error) {
	if !mu.TryLock() {
		return Result{}, ErrBusy
	}
	defer mu.Unlock()

	deadline := time.Now().Add(timeout)
	m, portName, err := openModem()
	if err != nil {
		return Result{}, err
	}
	defer m.close()
	m.deadline = deadline

	res := Result{Port: portName, Server: srv.String()}
	_, _ = m.command("ATE0", 2*time.Second) // echo o'chiriladi; javob muhim emas

	out, err := m.command("AT+CGSN", 3*time.Second)
	if err != nil {
		return res, fmt.Errorf("IMEI o'qilmadi: %w", err)
	}
	if mt := imeiRe.FindStringSubmatch(out); mt != nil {
		res.IMEI = mt[1]
	}

	orig, err := m.readFile(ParamFile)
	if err != nil {
		return res, fmt.Errorf("%s o'qilmadi: %w", ParamFile, err)
	}
	if prev, err := ReadServer(orig); err == nil {
		res.Previous = prev.String()
	}
	if backupDir != "" {
		name := res.IMEI
		if name == "" {
			name = "unknown"
		}
		file := filepath.Join(backupDir, fmt.Sprintf("vkrparam_%s_orig_%s.bin", name, time.Now().Format("20060102_150405")))
		if err := os.MkdirAll(backupDir, 0o755); err == nil {
			if err := os.WriteFile(file, orig, 0o644); err == nil {
				res.BackupFile = file
			}
		}
	}

	patched, err := PatchServer(orig, srv)
	if err != nil {
		return res, err
	}
	if !bytes.Equal(orig, patched) {
		if err := m.writeFile(ParamFile, patched); err != nil {
			return res, fmt.Errorf("%s yozilmadi: %w", ParamFile, err)
		}
		check, err := m.readFile(ParamFile)
		if err != nil {
			return res, fmt.Errorf("yozilgan fayl tekshirilmadi: %w", err)
		}
		if !bytes.Equal(check, patched) {
			return res, errors.New("yozilgan fayl mos kelmadi, qayta urinib ko'ring")
		}
	}
	// Qayta yuklash: modem darhol uziladi, javob kutilmaydi.
	_ = m.write("AT+CFUN=1,1\r")
	return res, nil
}

type modem struct {
	p        serial.Port
	deadline time.Time
}

// openModem Neoway portlarini ketma-ket ochib "AT" ga "OK" javob bergan birinchisini qaytaradi.
func openModem() (*modem, string, error) {
	ports, err := ListPorts()
	if err != nil {
		return nil, "", err
	}
	var lastErr error
	for _, p := range ports {
		sp, err := serial.Open(p.Name, &serial.Mode{BaudRate: baudRate, DataBits: 8, Parity: serial.NoParity, StopBits: serial.OneStopBit})
		if err != nil {
			lastErr = err
			continue
		}
		_ = sp.SetDTR(true)
		_ = sp.SetRTS(true)
		m := &modem{p: sp, deadline: time.Now().Add(5 * time.Second)}
		_ = sp.ResetInputBuffer()
		if _, err := m.command("AT", 1500*time.Millisecond); err == nil {
			return m, p.Name, nil
		}
		m.close()
	}
	if lastErr != nil {
		return nil, "", fmt.Errorf("%w: %v", ErrNoDevice, lastErr)
	}
	return nil, "", ErrNoDevice
}

func (m *modem) close() { _ = m.p.Close() }

func (m *modem) write(s string) error {
	_, err := m.p.Write([]byte(s))
	return err
}

// readUntil done true qaytarguncha yoki timeout/umumiy muddat tugaguncha o'qiydi.
func (m *modem) readUntil(timeout time.Duration, done func([]byte) (bool, error)) ([]byte, error) {
	end := time.Now().Add(timeout)
	if m.deadline.Before(end) {
		end = m.deadline
	}
	var buf []byte
	chunk := make([]byte, 4096)
	for {
		if ok, err := done(buf); ok || err != nil {
			return buf, err
		}
		left := time.Until(end)
		if left <= 0 {
			return buf, errors.New("qurilma javob bermadi (timeout)")
		}
		if left > 200*time.Millisecond {
			left = 200 * time.Millisecond
		}
		if err := m.p.SetReadTimeout(left); err != nil {
			return buf, err
		}
		n, err := m.p.Read(chunk)
		if err != nil {
			return buf, err
		}
		buf = append(buf, chunk[:n]...)
	}
}

func finalResult(buf []byte) (bool, error) {
	s := string(buf)
	switch {
	case strings.Contains(s, "\r\nOK\r\n") || strings.HasPrefix(s, "OK\r\n"):
		return true, nil
	case strings.Contains(s, "ERROR"):
		return true, fmt.Errorf("modem xatosi: %s", strings.TrimSpace(s))
	}
	return false, nil
}

// command AT buyruq yuborib OK gacha javobni qaytaradi.
func (m *modem) command(cmd string, timeout time.Duration) (string, error) {
	if err := m.write(cmd + "\r"); err != nil {
		return "", err
	}
	buf, err := m.readUntil(timeout, finalResult)
	return string(buf), err
}

// readFile modem faylini AT+FSRDFILE bilan o'qiydi; ma'lumot "+FSRDFILE: name,len," sarlavhasidan keyin keladi.
func (m *modem) readFile(name string) ([]byte, error) {
	if err := m.write(`AT+FSRDFILE="` + name + `"` + "\r"); err != nil {
		return nil, err
	}
	var start, size int
	buf, err := m.readUntil(10*time.Second, func(b []byte) (bool, error) {
		if size == 0 {
			loc := rdHeaderRe.FindSubmatchIndex(b)
			if loc == nil {
				if bytes.Contains(b, []byte("ERROR")) {
					return true, fmt.Errorf("modem xatosi: %s", strings.TrimSpace(string(b)))
				}
				return false, nil
			}
			n, err := strconv.Atoi(string(b[loc[2]:loc[3]]))
			if err != nil || n <= 0 {
				return true, errors.New("fayl sarlavhasi noto'g'ri")
			}
			start, size = loc[1], n
		}
		if len(b) < start+size {
			return false, nil
		}
		return bytes.Contains(b[start+size:], []byte("OK")), nil
	})
	if err != nil {
		return nil, err
	}
	if size != ParamFileSize {
		return nil, fmt.Errorf("fayl hajmi %d, kutilgan %d", size, ParamFileSize)
	}
	return append([]byte(nil), buf[start:start+size]...), nil
}

// writeFile modem fayliga AT+FSDWNFILE bilan xom baytlarni yozadi.
func (m *modem) writeFile(name string, data []byte) error {
	if err := m.write(fmt.Sprintf(`AT+FSDWNFILE="%s",%d`+"\r", name, len(data))); err != nil {
		return err
	}
	if _, err := m.readUntil(5*time.Second, func(b []byte) (bool, error) {
		if bytes.Contains(b, []byte(">")) {
			return true, nil
		}
		if bytes.Contains(b, []byte("ERROR")) {
			return true, fmt.Errorf("modem xatosi: %s", strings.TrimSpace(string(b)))
		}
		return false, nil
	}); err != nil {
		return err
	}
	if _, err := m.p.Write(data); err != nil {
		return err
	}
	_, err := m.readUntil(10*time.Second, finalResult)
	return err
}
