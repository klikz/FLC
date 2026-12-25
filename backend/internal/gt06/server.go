package gt06

import (
	"context"
	"errors"
	"net"
	"sync"
	"sync/atomic"
	"time"

	"github.com/rs/zerolog"
)

// Sink qabul qilingan ma'lumotni saqlaydi (DB adapteri, testda mock).
type Sink interface {
	DeviceLogin(ctx context.Context, imei, remoteAddr string) error
	DeviceStatus(ctx context.Context, imei string, st Status) error
	DevicePosition(ctx context.Context, imei string, p Position) error
	DeviceAlarm(ctx context.Context, imei string, p Position, st Status) error
}

// Server GT06 TCP serveri.
type Server struct {
	Addr        string
	Sink        Sink
	Log         zerolog.Logger
	IdleTimeout time.Duration // shu vaqt ichida paket kelmasa ulanish yopiladi

	mu       sync.Mutex
	sessions map[string]*session
	pending  map[uint32]chan string // serverFlag -> buyruq javobini kutayotgan kanal
	serial   atomic.Uint32
}

type session struct {
	conn    net.Conn
	writeMu sync.Mutex
	imei    string
}

func (s *session) write(b []byte) error {
	s.writeMu.Lock()
	defer s.writeMu.Unlock()
	_ = s.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
	_, err := s.conn.Write(b)
	return err
}

// ErrNotConnected — qurilma hozir serverga ulanmagan.
var ErrNotConnected = errors.New("gt06: device not connected")

// ListenAndServe ctx bekor qilinguncha ulanishlarni qabul qiladi.
func (s *Server) ListenAndServe(ctx context.Context) error {
	ln, err := net.Listen("tcp", s.Addr)
	if err != nil {
		return err
	}
	s.Log.Info().Str("addr", ln.Addr().String()).Msg("gt06 gps server listening")
	return s.Serve(ctx, ln)
}

// Serve berilgan listener orqali ishlaydi.
func (s *Server) Serve(ctx context.Context, ln net.Listener) error {
	if s.IdleTimeout <= 0 {
		s.IdleTimeout = 10 * time.Minute
	}
	var wg sync.WaitGroup
	conns := make(map[net.Conn]struct{})
	var connsMu sync.Mutex

	go func() {
		<-ctx.Done()
		_ = ln.Close()
		connsMu.Lock()
		for c := range conns {
			_ = c.Close()
		}
		connsMu.Unlock()
	}()

	for {
		conn, err := ln.Accept()
		if err != nil {
			if ctx.Err() != nil {
				wg.Wait()
				return nil
			}
			var ne net.Error
			if errors.As(err, &ne) && ne.Timeout() {
				time.Sleep(100 * time.Millisecond)
				continue
			}
			wg.Wait()
			return err
		}
		connsMu.Lock()
		conns[conn] = struct{}{}
		connsMu.Unlock()
		wg.Add(1)
		go func() {
			defer wg.Done()
			s.serveConn(ctx, conn)
			connsMu.Lock()
			delete(conns, conn)
			connsMu.Unlock()
		}()
	}
}

// Send ulangan qurilmaga matnli buyruq yuboradi (masalan "RESET#").
func (s *Server) Send(imei, text string) error {
	s.mu.Lock()
	sess := s.sessions[imei]
	s.mu.Unlock()
	if sess == nil {
		return ErrNotConnected
	}
	serial := uint16(s.serial.Add(1))
	return sess.write(Command(text, uint32(serial), serial))
}

// Request ulangan qurilmaga matnli buyruq yuboradi va uning javobini (0x21/0x15) kutadi.
// Javob ctx tugaguncha kelmasa context xatosi qaytadi.
func (s *Server) Request(ctx context.Context, imei, text string) (string, error) {
	s.mu.Lock()
	sess := s.sessions[imei]
	if sess == nil {
		s.mu.Unlock()
		return "", ErrNotConnected
	}
	serial := uint16(s.serial.Add(1))
	flag := uint32(serial)
	ch := make(chan string, 1)
	if s.pending == nil {
		s.pending = make(map[uint32]chan string)
	}
	s.pending[flag] = ch
	s.mu.Unlock()

	defer func() {
		s.mu.Lock()
		delete(s.pending, flag)
		s.mu.Unlock()
	}()

	if err := sess.write(Command(text, flag, serial)); err != nil {
		return "", err
	}
	select {
	case reply := <-ch:
		return reply, nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

// deliverReply buyruq javobini uni kutayotgan Request ga uzatadi.
func (s *Server) deliverReply(flag uint32, text string) {
	s.mu.Lock()
	ch := s.pending[flag]
	s.mu.Unlock()
	if ch == nil {
		return
	}
	select {
	case ch <- text:
	default:
	}
}

// Connected hozir ulangan qurilmalar IMEI ro'yxati.
func (s *Server) Connected() []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]string, 0, len(s.sessions))
	for imei := range s.sessions {
		out = append(out, imei)
	}
	return out
}

func (s *Server) register(sess *session) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.sessions == nil {
		s.sessions = make(map[string]*session)
	}
	if old := s.sessions[sess.imei]; old != nil && old != sess {
		_ = old.conn.Close()
	}
	s.sessions[sess.imei] = sess
}

func (s *Server) unregister(sess *session) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if sess.imei != "" && s.sessions[sess.imei] == sess {
		delete(s.sessions, sess.imei)
	}
}

func (s *Server) serveConn(ctx context.Context, conn net.Conn) {
	sess := &session{conn: conn}
	remote := conn.RemoteAddr().String()
	log := s.Log.With().Str("remote", remote).Logger()
	defer func() {
		s.unregister(sess)
		_ = conn.Close()
		log.Info().Str("imei", sess.imei).Msg("gt06 connection closed")
	}()
	log.Info().Msg("gt06 connection opened")

	buf := make([]byte, 0, 4096)
	chunk := make([]byte, 2048)
	for {
		_ = conn.SetReadDeadline(time.Now().Add(s.IdleTimeout))
		n, err := conn.Read(chunk)
		if n > 0 {
			// Kelgan har bir xom ma'lumot terminal va log faylga yoziladi.
			log.Info().Str("imei", sess.imei).Int("bytes", n).Hex("raw", chunk[:n]).Msg("gt06 rx")
			buf = append(buf, chunk[:n]...)
			for len(buf) > 0 {
				pkt, used := nextFrame(buf)
				if used == 0 {
					break
				}
				buf = buf[used:]
				if pkt == nil {
					log.Warn().Str("imei", sess.imei).Msg("gt06 bad frame skipped")
					continue
				}
				if err := s.handle(ctx, sess, remote, pkt, log); err != nil {
					log.Warn().Err(err).Msg("gt06 write failed")
					return
				}
			}
			if len(buf) > 4*maxPacketLen {
				buf = buf[:0]
			}
		}
		if err != nil {
			return
		}
	}
}

func (s *Server) handle(ctx context.Context, sess *session, remote string, pkt *Packet, log zerolog.Logger) error {
	dbCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	if pkt.Proto == ProtoLogin {
		imei := ParseIMEI(pkt.Content)
		if imei == "" {
			return nil
		}
		sess.imei = imei
		s.register(sess)
		log.Info().Str("imei", imei).Msg("gt06 login")
		if err := s.Sink.DeviceLogin(dbCtx, imei, remote); err != nil {
			log.Error().Err(err).Str("imei", imei).Msg("gt06 login save failed")
		}
		return sess.write(Ack(pkt.Proto, pkt.Serial))
	}

	imei := sess.imei
	if imei == "" {
		// Login bo'lmagan ulanish: protokol qoidasi 7 bo'yicha javob beramiz, lekin saqlamaymiz.
		log.Info().Hex("proto", []byte{pkt.Proto}).Uint16("serial", pkt.Serial).Hex("content", pkt.Content).Msg("gt06 packet before login")
		if pkt.Proto == ProtoHeartbeat || pkt.Proto == ProtoAlarm || pkt.Proto == ProtoAlarmOld {
			return sess.write(Ack(pkt.Proto, pkt.Serial))
		}
		return nil
	}
	l := log.With().Str("imei", imei).Logger()

	switch pkt.Proto {
	case ProtoHeartbeat:
		st, err := ParseHeartbeat(pkt.Content)
		if err != nil {
			l.Warn().Err(err).Hex("content", pkt.Content).Msg("gt06 bad heartbeat")
		} else {
			l.Info().Interface("status", st).Msg("gt06 heartbeat")
			if err := s.Sink.DeviceStatus(dbCtx, imei, st); err != nil {
				l.Error().Err(err).Msg("gt06 status save failed")
			}
		}
		return sess.write(Ack(pkt.Proto, pkt.Serial))

	case ProtoPosition, ProtoGPSLBS:
		p, err := ParsePosition(pkt.Content)
		if err != nil {
			l.Warn().Err(err).Hex("content", pkt.Content).Msg("gt06 bad position")
			return nil
		}
		l.Info().Hex("proto", []byte{pkt.Proto}).Interface("position", p).Msg("gt06 position")
		if err := s.Sink.DevicePosition(dbCtx, imei, p); err != nil {
			l.Error().Err(err).Msg("gt06 position save failed")
		}
		return nil

	case ProtoAlarm, ProtoAlarmOld:
		p, st, err := ParseAlarm(pkt.Content)
		if err != nil {
			l.Warn().Err(err).Hex("content", pkt.Content).Msg("gt06 bad alarm")
		} else {
			l.Info().Str("alarm", AlarmName(st.AlarmCode)).Interface("position", p).Interface("status", st).Msg("gt06 alarm")
			if err := s.Sink.DeviceAlarm(dbCtx, imei, p, st); err != nil {
				l.Error().Err(err).Msg("gt06 alarm save failed")
			}
		}
		return sess.write(Ack(pkt.Proto, pkt.Serial))

	case ProtoString, ProtoCommandReply:
		flag, text := ParseCommandReply(pkt.Proto, pkt.Content)
		l.Info().Uint32("flag", flag).Str("reply", text).Msg("gt06 command reply")
		s.deliverReply(flag, text)
		return nil

	default:
		l.Info().Hex("proto", []byte{pkt.Proto}).Uint16("serial", pkt.Serial).Hex("content", pkt.Content).Msg("gt06 unhandled packet")
		return nil
	}
}
