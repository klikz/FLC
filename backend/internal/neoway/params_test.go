package neoway

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func backup(t *testing.T, name string) []byte {
	t.Helper()
	data, err := os.ReadFile(filepath.Join("..", "..", "..", "scripts", "gps-backup", name))
	if err != nil {
		t.Skipf("backup not available: %v", err)
	}
	return data
}

// Qo'lda tayyorlangan (tekshirilgan) yangi fayl bilan PatchServer natijasi bir xil bo'lishi kerak.
func TestPatchServerMatchesManualFile(t *testing.T) {
	const imei = "864520061107639"
	orig := backup(t, "vkrparam_"+imei+"_orig.bin")
	want := backup(t, "vkrparam_"+imei+"_new.bin")

	srv, err := ParseServer("5.133.121.155:5006")
	if err != nil {
		t.Fatal(err)
	}
	got, err := PatchServer(orig, srv)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(got, want) {
		for i := range got {
			if got[i] != want[i] {
				t.Fatalf("first diff at 0x%x: got %02x want %02x", i, got[i], want[i])
			}
		}
	}
	if got[offIPPort] != 0x8E || got[offIPPort+1] != 0x13 {
		t.Fatalf("port bytes = % x, want 8e 13", got[offIPPort:offIPPort+2])
	}
	cur, err := ReadServer(orig)
	if err != nil {
		t.Fatal(err)
	}
	if cur.Host != "WW9016.GPSOG.COM" || cur.Port != 9016 {
		t.Fatalf("orig server = %v", cur)
	}
	if s, _ := ReadServer(got); s != srv {
		t.Fatalf("patched server = %v, want %v", s, srv)
	}
}

func TestPatchServerSynthetic(t *testing.T) {
	data := bytes.Repeat([]byte{0xAA}, ParamFileSize)
	got, err := PatchServer(data, Server{Host: "10.0.0.1", Port: 80})
	if err != nil {
		t.Fatal(err)
	}
	if data[offType] != 0xAA {
		t.Fatal("input mutated")
	}
	if got[offType] != 0 || got[0] != 0xAA || got[offDomainPort+2] != 0xAA {
		t.Fatal("bytes outside server block changed or type not set")
	}
	if s, _ := ReadServer(got); s != (Server{Host: "10.0.0.1", Port: 80}) {
		t.Fatalf("server = %v", s)
	}
	if _, err := PatchServer(data[:10], Server{Host: "1.1.1.1", Port: 1}); err == nil {
		t.Fatal("want size error")
	}
}

func TestParseServer(t *testing.T) {
	for _, bad := range []string{"", "1.2.3.4", "host.com:5006", "1.2.3.4:0", "1.2.3.4:70000", "::1:80"} {
		if _, err := ParseServer(bad); err == nil {
			t.Errorf("ParseServer(%q) want error", bad)
		}
	}
	if s, err := ParseServer(" 5.133.121.155:5006 "); err != nil || s.Port != 5006 || s.Host != "5.133.121.155" {
		t.Fatalf("got %v %v", s, err)
	}
}
