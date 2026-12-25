package gt06

import (
	"bytes"
	"context"
	"encoding/hex"
	"io"
	"math"
	"net"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/rs/zerolog"
)

func mustHex(t *testing.T, s string) []byte {
	t.Helper()
	b, err := hex.DecodeString(strings.ReplaceAll(s, " ", ""))
	if err != nil {
		t.Fatal(err)
	}
	return b
}

// PDF Appendix B namunalari.
const (
	pdfLogin      = "78 78 11 01 03 59 09 73 70 00 83 13 00 5A 21 22 00 01 0B 80 0D 0A"
	pdfLoginAck   = "78 78 05 01 00 01 D9 DC 0D 0A"
	pdfGPS        = "78 78 22 22 16 04 17 0D 2F 1D CC 01 61 E7 79 08 08 A2 FB 11 14 4E 00 00 00 00 00 00 00 00 00 00 01 00 10 AF 62 0D 0A"
	pdfHeartbeat  = "78 78 0A 13 00 06 04 01 02 00 0C D2 FA 0D 0A"
	pdfHeartAck   = "78 78 05 13 00 0C 32 14 0D 0A"
	pdfAlarm      = "78 78 25 26 16 04 19 09 17 32 CD 01 64 51 A9 08 06 94 48 00 15 1A 08 01 94 2D 55 02 00 FC E7 40 06 04 13 02 02 CE 80 86 0D 0A"
	pdfAlarmAck   = "78 78 05 26 02 CE 5B A9 0D 0A"
	pdfCmdRelay   = "78 78 15 80 0F 00 01 A9 58 44 59 44 2C 30 30 30 30 30 30 23 00 A0 DC F1 0D 0A"
	pdfCmdReply15 = "78 78 18 15 10 00 01 A9 58 44 59 44 3D 53 75 63 63 65 73 73 21 00 02 00 18 91 77 0D 0A"
)

func TestCRCAndAck(t *testing.T) {
	if got := Ack(ProtoLogin, 1); !bytes.Equal(got, mustHex(t, pdfLoginAck)) {
		t.Fatalf("login ack = % X", got)
	}
	if got := Ack(ProtoHeartbeat, 0x0C); !bytes.Equal(got, mustHex(t, pdfHeartAck)) {
		t.Fatalf("heartbeat ack = % X", got)
	}
	if got := Ack(ProtoAlarm, 0x02CE); !bytes.Equal(got, mustHex(t, pdfAlarmAck)) {
		t.Fatalf("alarm ack = % X", got)
	}
	if got := Ack(ProtoHeartbeat, 0x11); !bytes.Equal(got, mustHex(t, "78 78 05 13 00 11 F9 70 0D 0A")) {
		t.Fatalf("heartbeat ack 2 = % X", got)
	}
}

func TestCommandEncoding(t *testing.T) {
	want := mustHex(t, pdfCmdRelay)
	// PDF namunasida til maydoni yo'q (00 A0 — seriya); bizda oxirida til (00 02) bor.
	pkt, _ := nextFrame(want)
	if pkt == nil || pkt.Proto != ProtoServerCommand {
		t.Fatal("pdf command not parsed")
	}
	got := Command("DYD,000000#", 0x0001A958, 0x00A0)
	gp, _ := nextFrame(got)
	if gp == nil || !bytes.Equal(gp.Content[:len(gp.Content)-2], pkt.Content) || gp.Serial != pkt.Serial {
		t.Fatalf("command = % X", got)
	}
}

func TestParseLogin(t *testing.T) {
	pkt, used := nextFrame(mustHex(t, pdfLogin))
	if pkt == nil || used != 22 || pkt.Proto != ProtoLogin || pkt.Serial != 1 {
		t.Fatalf("pkt=%+v used=%d", pkt, used)
	}
	if imei := ParseIMEI(pkt.Content); imei != "359097370008313" {
		t.Fatalf("imei = %q", imei)
	}
}

func TestParsePosition(t *testing.T) {
	pkt, _ := nextFrame(mustHex(t, pdfGPS))
	if pkt == nil || pkt.Proto != ProtoPosition || pkt.Serial != 0x10 {
		t.Fatalf("pkt=%+v", pkt)
	}
	p, err := ParsePosition(pkt.Content)
	if err != nil {
		t.Fatal(err)
	}
	if !p.Time.Equal(time.Date(2022, 4, 23, 13, 47, 29, 0, time.UTC)) {
		t.Fatalf("time = %v", p.Time)
	}
	wantLat := float64(0x0161E779) / 30000 / 60
	wantLng := float64(0x0808A2FB) / 30000 / 60
	if math.Abs(p.Lat-wantLat) > 1e-9 || math.Abs(p.Lng-wantLng) > 1e-9 {
		t.Fatalf("lat/lng = %v %v", p.Lat, p.Lng)
	}
	if !p.Fixed || p.Course != 0x4E || p.Speed != 0x11 || p.Satellites != 0x0C {
		t.Fatalf("pos = %+v", p)
	}
	if p.ACC == nil || *p.ACC || !p.Retransmit {
		t.Fatalf("acc/retx = %+v", p)
	}
}

func TestParseSouthWest(t *testing.T) {
	c := mustHex(t, pdfGPS)
	pkt, _ := nextFrame(c)
	content := append([]byte(nil), pkt.Content...)
	content[16] = 0x18 // fixed + west, bit2=0 → south
	p, _ := ParsePosition(content)
	if p.Lat >= 0 || p.Lng >= 0 {
		t.Fatalf("expected S/W, got %v %v", p.Lat, p.Lng)
	}
}

func TestParseHeartbeatAndAlarm(t *testing.T) {
	pkt, _ := nextFrame(mustHex(t, pdfHeartbeat))
	st, err := ParseHeartbeat(pkt.Content)
	if err != nil || st.VoltageLevel != 6 || st.GSMSignal != 4 || st.ExtVoltage != nil {
		t.Fatalf("st=%+v err=%v", st, err)
	}

	ext, _ := ParseHeartbeat([]byte{0x46, 0xF0, 0x02, 0x7E, 0x02})
	if ext.ExtVoltage == nil || *ext.ExtVoltage != 12.6 {
		t.Fatalf("ext voltage = %+v", ext)
	}

	pkt, _ = nextFrame(mustHex(t, pdfAlarm))
	if pkt == nil || pkt.Serial != 0x02CE {
		t.Fatalf("alarm pkt=%+v", pkt)
	}
	p, ast, err := ParseAlarm(pkt.Content)
	if err != nil {
		t.Fatal(err)
	}
	if ast.TerminalInfo != 0x40 || ast.VoltageLevel != 6 || ast.GSMSignal != 4 || ast.AlarmCode != 0x13 {
		t.Fatalf("alarm st=%+v", ast)
	}
	if p.MCC != 0x0194 || p.LAC != 0x5502 || p.CellID != 0x00FCE7 {
		t.Fatalf("alarm lbs=%+v", p)
	}
}

func TestCommandReply(t *testing.T) {
	pkt, _ := nextFrame(mustHex(t, pdfCmdReply15))
	if pkt == nil {
		t.Fatal("not parsed")
	}
	flag, text := ParseCommandReply(pkt.Proto, pkt.Content)
	if flag != 0x0001A958 || text != "DYD=Success!" {
		t.Fatalf("flag=%X text=%q", flag, text)
	}
}

func TestFrameSplitAndGarbage(t *testing.T) {
	stream := append([]byte{0x00, 0x11, 0x78}, mustHex(t, pdfLogin)...)
	stream = append(stream, mustHex(t, pdfHeartbeat)...)
	bad := mustHex(t, pdfHeartbeat)
	bad[5] ^= 0xFF // CRC buziladi
	stream = append(stream, bad...)
	stream = append(stream, mustHex(t, pdfGPS)...)

	var got []byte
	buf := []byte{}
	for i := 0; i < len(stream); i++ { // baytma-bayt kelishi
		buf = append(buf, stream[i])
		for {
			pkt, used := nextFrame(buf)
			if used == 0 {
				break
			}
			buf = buf[used:]
			if pkt != nil {
				got = append(got, pkt.Proto)
			}
		}
	}
	if !bytes.Equal(got, []byte{ProtoLogin, ProtoHeartbeat, ProtoPosition}) {
		t.Fatalf("protos = % X", got)
	}
}

type memSink struct {
	mu        sync.Mutex
	logins    []string
	positions []Position
	statuses  []Status
	alarms    []Status
}

func (m *memSink) DeviceLogin(_ context.Context, imei, _ string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.logins = append(m.logins, imei)
	return nil
}
func (m *memSink) DeviceStatus(_ context.Context, _ string, st Status) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.statuses = append(m.statuses, st)
	return nil
}
func (m *memSink) DevicePosition(_ context.Context, _ string, p Position) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.positions = append(m.positions, p)
	return nil
}
func (m *memSink) DeviceAlarm(_ context.Context, _ string, _ Position, st Status) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.alarms = append(m.alarms, st)
	return nil
}

func TestServerSession(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	sink := &memSink{}
	srv := &Server{Sink: sink, Log: zerolog.Nop()}
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- srv.Serve(ctx, ln) }()

	conn, err := net.Dial("tcp", ln.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(5 * time.Second))

	expect := func(want string) {
		t.Helper()
		w := mustHex(t, want)
		got := make([]byte, len(w))
		if _, err := io.ReadFull(conn, got); err != nil {
			t.Fatal(err)
		}
		if !bytes.Equal(got, w) {
			t.Fatalf("got % X want % X", got, w)
		}
	}

	login := mustHex(t, pdfLogin)
	_, _ = conn.Write(login[:7]) // bo'linib kelgan paket
	time.Sleep(20 * time.Millisecond)
	_, _ = conn.Write(login[7:])
	expect(pdfLoginAck)

	_, _ = conn.Write(mustHex(t, pdfGPS))
	_, _ = conn.Write(mustHex(t, pdfHeartbeat))
	expect(pdfHeartAck)
	_, _ = conn.Write(mustHex(t, pdfAlarm))
	expect(pdfAlarmAck)

	if err := srv.Send("359097370008313", "RESET#"); err != nil {
		t.Fatal(err)
	}
	hdr := make([]byte, 4)
	if _, err := io.ReadFull(conn, hdr); err != nil || hdr[3] != ProtoServerCommand {
		t.Fatalf("command hdr % X err=%v", hdr, err)
	}
	rest := make([]byte, int(hdr[2])-1+2)
	if _, err := io.ReadFull(conn, rest); err != nil {
		t.Fatal(err)
	}

	// Request: buyruq yuboriladi, terminal 0x21 bilan javob beradi, javob qaytariladi.
	type result struct {
		reply string
		err   error
	}
	res := make(chan result, 1)
	go func() {
		reply, err := srv.Request(context.Background(), "359097370008313", "TIMER#")
		res <- result{reply, err}
	}()
	if _, err := io.ReadFull(conn, hdr); err != nil || hdr[3] != ProtoServerCommand {
		t.Fatalf("request hdr % X err=%v", hdr, err)
	}
	rest = make([]byte, int(hdr[2])-1+2)
	if _, err := io.ReadFull(conn, rest); err != nil {
		t.Fatal(err)
	}
	flag := rest[1:5] // [buyruq uzunligi][serverFlag 4 bayt]...
	if !bytes.Contains(rest, []byte("TIMER#")) {
		t.Fatalf("request body % X", rest)
	}
	replyContent := append(append([]byte{}, flag...), 0x01)
	replyContent = append(replyContent, "TIMER=10,180"...)
	_, _ = conn.Write(encode(ProtoString, replyContent, 0x0042, false))
	select {
	case r := <-res:
		if r.err != nil || r.reply != "TIMER=10,180" {
			t.Fatalf("request = %q, %v", r.reply, r.err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("request reply not delivered")
	}

	// Ulanmagan qurilma
	if _, err := srv.Request(context.Background(), "000", "TIMER#"); err != ErrNotConnected {
		t.Fatalf("not connected err = %v", err)
	}

	sink.mu.Lock()
	if len(sink.logins) != 1 || sink.logins[0] != "359097370008313" || len(sink.positions) != 1 ||
		len(sink.statuses) != 1 || len(sink.alarms) != 1 {
		t.Fatalf("sink = %+v", sink)
	}
	sink.mu.Unlock()

	cancel()
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("server did not stop")
	}
}
