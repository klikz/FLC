// Package neoway USB ga ulangan WanWay (Neoway N58 modemli) GPS trackerning server adresini
// modem fayl tizimidagi /vkrparam.txt faylini AT buyruqlari orqali o'zgartirib sozlaydi.
package neoway

import (
	"encoding/binary"
	"errors"
	"fmt"
	"net"
	"strconv"
	"strings"
)

// ParamFile — tracker ilovasi server sozlamasini saqlaydigan modem fayli.
const ParamFile = "/vkrparam.txt"

// ParamFileSize — /vkrparam.txt hajmi (bayt).
const ParamFileSize = 1088

// /vkrparam.txt ichidagi server bloki: [type 0=IP/1=domen][IP 32B][u16 LE port][domen 64B][u16 LE port].
const (
	offType       = 0x05
	offIP         = 0x06
	ipLen         = 32
	offIPPort     = offIP + ipLen // 0x26
	offDomain     = offIPPort + 2 // 0x28
	domainLen     = 64
	offDomainPort = offDomain + domainLen // 0x68
)

// Server — trackerga yoziladigan server adresi.
type Server struct {
	Host string
	Port int
}

func (s Server) String() string { return net.JoinHostPort(s.Host, strconv.Itoa(s.Port)) }

// ParseServer "host:port" ni tekshirib ajratadi. Host IPv4 bo'lishi shart (tracker IP rejimida yoziladi).
func ParseServer(v string) (Server, error) {
	host, portStr, err := net.SplitHostPort(strings.TrimSpace(v))
	if err != nil {
		return Server{}, errors.New("server adresi host:port ko'rinishida bo'lishi kerak")
	}
	ip := net.ParseIP(host)
	if ip == nil || ip.To4() == nil {
		return Server{}, errors.New("host IPv4 adres bo'lishi kerak")
	}
	port, err := strconv.Atoi(portStr)
	if err != nil || port < 1 || port > 65535 {
		return Server{}, errors.New("port 1-65535 oralig'ida bo'lishi kerak")
	}
	return Server{Host: ip.To4().String(), Port: port}, nil
}

// PatchServer /vkrparam.txt nusxasida server adresini almashtiradi: turi IP (0), IP va domen
// slotlariga host, ikkala port maydoniga port yoziladi. Asl bayt massiv o'zgarmaydi.
func PatchServer(data []byte, srv Server) ([]byte, error) {
	if len(data) != ParamFileSize {
		return nil, fmt.Errorf("param fayl hajmi %d, kutilgan %d", len(data), ParamFileSize)
	}
	if len(srv.Host) >= ipLen {
		return nil, errors.New("host juda uzun")
	}
	out := make([]byte, len(data))
	copy(out, data)
	out[offType] = 0
	writeField(out[offIP:offIP+ipLen], srv.Host)
	binary.LittleEndian.PutUint16(out[offIPPort:], uint16(srv.Port))
	writeField(out[offDomain:offDomain+domainLen], srv.Host)
	binary.LittleEndian.PutUint16(out[offDomainPort:], uint16(srv.Port))
	return out, nil
}

// ReadServer fayldagi joriy server adresini (turiga qarab IP yoki domen sloti) qaytaradi.
func ReadServer(data []byte) (Server, error) {
	if len(data) != ParamFileSize {
		return Server{}, fmt.Errorf("param fayl hajmi %d, kutilgan %d", len(data), ParamFileSize)
	}
	if data[offType] == 1 {
		return Server{Host: readField(data[offDomain : offDomain+domainLen]),
			Port: int(binary.LittleEndian.Uint16(data[offDomainPort:]))}, nil
	}
	return Server{Host: readField(data[offIP : offIP+ipLen]),
		Port: int(binary.LittleEndian.Uint16(data[offIPPort:]))}, nil
}

func writeField(dst []byte, v string) {
	for i := range dst {
		dst[i] = 0
	}
	copy(dst, v)
}

func readField(b []byte) string {
	if i := strings.IndexByte(string(b), 0); i >= 0 {
		b = b[:i]
	}
	return string(b)
}
