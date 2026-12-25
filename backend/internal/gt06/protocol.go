// Package gt06 WanWay (GT06/Concox turidagi) GPS trackerlarining binar TCP
// protokolini qabul qiladi: paketlarni ajratadi, CRC-ITU ni tekshiradi,
// login/pozitsiya/alarm/heartbeat paketlarini o'qiydi va javob paketlarini tuzadi.
package gt06

import (
	"encoding/binary"
	"encoding/hex"
	"errors"
	"strings"
	"time"
)

// Protokol raqamlari (WanWay Protocol V3, 4.3).
const (
	ProtoLogin         byte = 0x01
	ProtoGPSLBS        byte = 0x12 // eski GT06 pozitsiya paketi
	ProtoHeartbeat     byte = 0x13
	ProtoCommandReply  byte = 0x15 // eski formatdagi komanda javobi
	ProtoAlarmOld      byte = 0x16 // eski GT06 alarm paketi
	ProtoString        byte = 0x21
	ProtoPosition      byte = 0x22
	ProtoLBS           byte = 0x24
	ProtoAlarm         byte = 0x26
	ProtoTimeZone      byte = 0x27
	ProtoAddressQuery  byte = 0x2A
	ProtoWiFi          byte = 0x2C
	ProtoServerCommand byte = 0x80
	ProtoGeneralInfo   byte = 0x94
)

const maxPacketLen = 2048

var errBadPacket = errors.New("gt06: bad packet")

// Packet — CRC tekshiruvidan o'tgan bitta paket.
type Packet struct {
	Proto   byte
	Content []byte // protokol raqami va seriya raqami orasidagi ma'lumot
	Serial  uint16
	Long    bool // 0x79 0x79 (2 baytli uzunlik) bilan kelgan
}

var crcTable = func() [256]uint16 {
	var t [256]uint16
	for i := range t {
		c := uint16(i)
		for range 8 {
			if c&1 != 0 {
				c = (c >> 1) ^ 0x8408
			} else {
				c >>= 1
			}
		}
		t[i] = c
	}
	return t
}()

// CRC16 — protokoldagi CRC-ITU (Appendix A): boshlang'ich 0xFFFF, natija inversiya qilinadi.
func CRC16(data []byte) uint16 {
	fcs := uint16(0xFFFF)
	for _, b := range data {
		fcs = (fcs >> 8) ^ crcTable[(fcs^uint16(b))&0xFF]
	}
	return ^fcs
}

// nextFrame buf boshidan bitta paketni ajratadi. consumed — buferdan olib
// tashlash kerak bo'lgan baytlar soni. pkt nil va consumed 0 bo'lsa, ko'proq
// ma'lumot kutish kerak. pkt nil, consumed > 0 bo'lsa — axlat/buzuq paket tashlandi.
func nextFrame(buf []byte) (pkt *Packet, consumed int) {
	start := -1
	for i := 0; i+1 < len(buf); i++ {
		if (buf[i] == 0x78 && buf[i+1] == 0x78) || (buf[i] == 0x79 && buf[i+1] == 0x79) {
			start = i
			break
		}
	}
	if start < 0 {
		// Oxirgi bayt keyingi start bitining yarmi bo'lishi mumkin.
		if n := len(buf); n > 0 && (buf[n-1] == 0x78 || buf[n-1] == 0x79) {
			return nil, n - 1
		}
		return nil, len(buf)
	}
	if start > 0 {
		return nil, start
	}

	long := buf[0] == 0x79
	hdr := 3
	if long {
		hdr = 4
	}
	if len(buf) < hdr {
		return nil, 0
	}
	var length int
	if long {
		length = int(binary.BigEndian.Uint16(buf[2:4]))
	} else {
		length = int(buf[2])
	}
	// length = protokol(1) + ma'lumot(N) + seriya(2) + CRC(2)
	if length < 5 || length > maxPacketLen {
		return nil, 1
	}
	total := hdr + length + 2
	if len(buf) < total {
		// Soxta start bitida qotib qolmaslik uchun: keyinroq to'liq va
		// to'g'ri paket bo'lsa, o'shangacha tashlab yuboramiz.
		for i := 1; i+1 < len(buf); i++ {
			if (buf[i] == 0x78 && buf[i+1] == 0x78) || (buf[i] == 0x79 && buf[i+1] == 0x79) {
				if completeFrame(buf[i:]) {
					return nil, i
				}
			}
		}
		return nil, 0
	}
	if buf[total-2] != 0x0D || buf[total-1] != 0x0A {
		return nil, 1
	}
	crc := binary.BigEndian.Uint16(buf[total-4 : total-2])
	if CRC16(buf[2:total-4]) != crc {
		return nil, 1
	}
	return &Packet{
		Proto:   buf[hdr],
		Content: append([]byte(nil), buf[hdr+1:total-6]...),
		Serial:  binary.BigEndian.Uint16(buf[total-6 : total-4]),
		Long:    long,
	}, total
}

// encode paketni to'liq baytlarga aylantiradi (start, uzunlik, CRC, stop bilan).
func encode(proto byte, content []byte, serial uint16, long bool) []byte {
	length := 1 + len(content) + 2 + 2
	out := make([]byte, 0, length+6)
	if long || length > 0xFF {
		out = append(out, 0x79, 0x79, byte(length>>8), byte(length))
	} else {
		out = append(out, 0x78, 0x78, byte(length))
	}
	out = append(out, proto)
	out = append(out, content...)
	out = append(out, byte(serial>>8), byte(serial))
	crc := CRC16(out[2:])
	return append(out, byte(crc>>8), byte(crc), 0x0D, 0x0A)
}

// Ack — terminal paketiga server javobi (protokol raqami bir xil, 5.1.2 / 5.4.2).
func Ack(proto byte, serial uint16) []byte {
	return encode(proto, nil, serial, false)
}

// Command — serverdan terminalga matnli buyruq (0x80, 6.1), masalan "RESET#".
// serverFlag terminal javobida (0x21/0x15) qaytariladi.
func Command(text string, serverFlag uint32, serial uint16) []byte {
	content := make([]byte, 0, 1+4+len(text)+2)
	content = append(content, byte(4+len(text)))
	content = binary.BigEndian.AppendUint32(content, serverFlag)
	content = append(content, text...)
	content = append(content, 0x00, 0x02) // til: ingliz
	return encode(ProtoServerCommand, content, serial, false)
}

// ParseIMEI login paketidagi 8 baytli BCD terminal ID dan IMEI ni oladi.
func ParseIMEI(b []byte) string {
	if len(b) < 8 {
		return ""
	}
	s := strings.TrimLeft(hex.EncodeToString(b[:8]), "0")
	if len(s) > 15 {
		s = s[len(s)-15:]
	}
	return s
}

// Position — GPS ma'lumoti (5.2).
type Position struct {
	Time         time.Time
	Satellites   int
	Lat          float64
	Lng          float64
	Speed        int // km/soat
	Course       int // gradus
	Fixed        bool
	MCC          int
	MNC          int
	LAC          int
	CellID       int
	ACC          *bool
	Retransmit   bool
	MileageMeter *uint32
}

// Status — terminal holati (heartbeat va alarm paketlari, 5.3.1.14–5.4.1.7).
type Status struct {
	TerminalInfo byte
	VoltageLevel int      // 0..6
	ExtVoltage   *float64 // tashqi kuchlanish (V), agar qurilma yuborsa
	GSMSignal    int      // 0..4
	AlarmCode    byte     // 0x00 = alarm yo'q
}

// ACC terminal info ning 1-biti.
func (s Status) ACC() bool { return s.TerminalInfo&0x02 != 0 }

func parseTime(b []byte) time.Time {
	return time.Date(2000+int(b[0]), time.Month(b[1]), int(b[2]), int(b[3]), int(b[4]), int(b[5]), 0, time.UTC)
}

// parseGPS vaqt + GPS blokini (18 bayt) o'qiydi.
func parseGPS(c []byte) (Position, error) {
	if len(c) < 18 {
		return Position{}, errBadPacket
	}
	p := Position{Time: parseTime(c[0:6]), Satellites: int(c[6] & 0x0F)}
	lat := float64(binary.BigEndian.Uint32(c[7:11])) / 30000 / 60
	lng := float64(binary.BigEndian.Uint32(c[11:15])) / 30000 / 60
	p.Speed = int(c[15])
	cs := binary.BigEndian.Uint16(c[16:18])
	p.Course = int(cs & 0x03FF)
	p.Fixed = cs&0x1000 != 0
	if cs&0x0400 == 0 { // bit2 = 0 → janubiy kenglik
		lat = -lat
	}
	if cs&0x0800 != 0 { // bit3 = 1 → g'arbiy uzunlik
		lng = -lng
	}
	p.Lat, p.Lng = lat, lng
	return p, nil
}

// parseLBS MCC/MNC/LAC/CellID ni o'qiydi, o'qilgan baytlar sonini qaytaradi.
func parseLBS(p *Position, c []byte) int {
	if len(c) < 8 {
		return 0
	}
	mcc := binary.BigEndian.Uint16(c[0:2])
	n := 2
	if mcc&0x8000 != 0 && len(c) >= 9 { // 2 baytli MNC varianti
		p.MNC = int(binary.BigEndian.Uint16(c[2:4]))
		n = 4
	} else {
		p.MNC = int(c[2])
		n = 3
	}
	p.MCC = int(mcc & 0x7FFF)
	if len(c) < n+5 {
		return 0
	}
	p.LAC = int(binary.BigEndian.Uint16(c[n : n+2]))
	p.CellID = int(c[n+2])<<16 | int(c[n+3])<<8 | int(c[n+4])
	return n + 5
}

// ParsePosition 0x22 (va eski 0x12) paketini o'qiydi.
func ParsePosition(c []byte) (Position, error) {
	p, err := parseGPS(c)
	if err != nil {
		return p, err
	}
	rest := c[18:]
	n := parseLBS(&p, rest)
	if n == 0 {
		return p, nil
	}
	rest = rest[n:]
	if len(rest) >= 3 {
		acc := rest[0] != 0
		p.ACC = &acc
		p.Retransmit = rest[2] == 0x01
		if len(rest) >= 7 {
			m := binary.BigEndian.Uint32(rest[3:7])
			p.MileageMeter = &m
		}
	}
	return p, nil
}

// parseStatusBlock terminal info, voltaj, GSM va 2 baytli alarm/til blokini o'qiydi.
func parseStatusBlock(b []byte) Status {
	st := Status{TerminalInfo: b[0], GSMSignal: int(b[2]), AlarmCode: b[3]}
	if b[1]>>4 == 0x0F {
		v := float64(int(b[1]&0x0F)<<8|int(b[3])) / 10
		st.ExtVoltage = &v
		st.VoltageLevel = 6
		st.AlarmCode = 0
	} else {
		st.VoltageLevel = int(b[1])
	}
	return st
}

// ParseHeartbeat 0x13 paketini o'qiydi (5.4.1).
func ParseHeartbeat(c []byte) (Status, error) {
	if len(c) < 5 {
		return Status{}, errBadPacket
	}
	return parseStatusBlock(c[:5]), nil
}

// ParseAlarm 0x26 (va eski 0x16) paketini o'qiydi: pozitsiya + oxirgi 5 bayt holat.
func ParseAlarm(c []byte) (Position, Status, error) {
	if len(c) < 18+5 {
		return Position{}, Status{}, errBadPacket
	}
	p, err := parseGPS(c)
	if err != nil {
		return p, Status{}, err
	}
	statusAt := len(c) - 5
	if lbs := c[18:statusAt]; len(lbs) > 1 {
		parseLBS(&p, lbs[1:]) // birinchi bayt — LBS uzunligi
	}
	st := parseStatusBlock(c[statusAt:])
	st.AlarmCode = c[statusAt+3] // alarmda 4-bayt doim alarm kodi
	acc := st.ACC()
	p.ACC = &acc
	return p, st, nil
}

// AlarmName alarm kodining nomi (5.3.1.17).
func AlarmName(code byte) string {
	switch code {
	case 0x00:
		return "normal"
	case 0x01:
		return "sos"
	case 0x02:
		return "power_cut"
	case 0x03:
		return "vibration"
	case 0x04:
		return "fence_in"
	case 0x05:
		return "fence_out"
	case 0x06:
		return "speeding"
	case 0x09:
		return "movement"
	case 0x0A:
		return "gps_blind_in"
	case 0x0B:
		return "gps_blind_out"
	case 0x0C:
		return "power_on"
	case 0x0E:
		return "ext_low_battery"
	case 0x0F:
		return "ext_low_battery_protect"
	case 0x11:
		return "power_off"
	case 0x13:
		return "tamper"
	case 0x14:
		return "door"
	case 0x15:
		return "low_power_shutdown"
	case 0x21:
		return "acc_on"
	case 0x22:
		return "acc_off"
	case 0x29:
		return "rapid_acceleration"
	case 0x2C:
		return "collision"
	case 0x2D:
		return "flip"
	case 0x30:
		return "harsh_braking"
	case 0x4C:
		return "sharp_turn"
	default:
		return "unknown"
	}
}

// ParseCommandReply terminalning buyruqqa javob matnini oladi (0x21 — 6.2, 0x15 — eski format).
func ParseCommandReply(proto byte, c []byte) (serverFlag uint32, text string) {
	switch proto {
	case ProtoString:
		if len(c) < 5 {
			return 0, ""
		}
		serverFlag = binary.BigEndian.Uint32(c[0:4])
		body := c[5:]
		if c[4] == 0x02 { // UTF16-BE
			var sb strings.Builder
			for i := 0; i+1 < len(body); i += 2 {
				sb.WriteRune(rune(binary.BigEndian.Uint16(body[i : i+2])))
			}
			return serverFlag, sb.String()
		}
		return serverFlag, string(body)
	case ProtoCommandReply:
		if len(c) < 5 {
			return 0, ""
		}
		serverFlag = binary.BigEndian.Uint32(c[1:5])
		end := 1 + int(c[0])
		if end > len(c) {
			end = len(c)
		}
		if end < 5 {
			end = 5
		}
		return serverFlag, string(c[5:end])
	}
	return 0, ""
}

// completeFrame buf boshida to'liq, CRC to'g'ri paket borligini tekshiradi (rekursiyasiz).
func completeFrame(buf []byte) bool {
	if len(buf) < 4 {
		return false
	}
	hdr, length := 3, int(buf[2])
	if buf[0] == 0x79 {
		hdr, length = 4, int(binary.BigEndian.Uint16(buf[2:4]))
	}
	total := hdr + length + 2
	if length < 5 || length > maxPacketLen || len(buf) < total {
		return false
	}
	return buf[total-2] == 0x0D && buf[total-1] == 0x0A &&
		CRC16(buf[2:total-4]) == binary.BigEndian.Uint16(buf[total-4:total-2])
}
