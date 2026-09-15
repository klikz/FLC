package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const webDir = "web"

func (s *ServerModel) configureStatic() {
	s.Router.GET("/api/uploads/sign", s.Utils.Authenticate(), s.signUploadURL)
	s.Router.GET("/uploads/*filepath", s.serveSignedUpload)

	if _, err := os.Stat(webDir); err != nil {
		return
	}

	assetsDir := filepath.Join(webDir, "assets")
	if _, err := os.Stat(assetsDir); err == nil {
		s.Router.Static("/assets", assetsDir)
	}

	s.Router.NoRoute(s.spaFallback)
}

func (s *ServerModel) signUploadURL(c *gin.Context) {
	cleanPath, ok := safeUploadPath(c.Query("path"))
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}
	if info, err := os.Stat(filepath.Join("uploads", filepath.FromSlash(cleanPath))); err != nil || info.IsDir() {
		c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
		return
	}

	expires := time.Now().Add(5 * time.Minute).Unix()
	signature := s.uploadSignature(cleanPath, expires)
	c.JSON(http.StatusOK, gin.H{
		"url": "/uploads/" + escapeUploadPath(cleanPath) +
			"?expires=" + strconv.FormatInt(expires, 10) +
			"&signature=" + signature,
	})
}

func (s *ServerModel) serveSignedUpload(c *gin.Context) {
	cleanPath, ok := safeUploadPath(c.Param("filepath"))
	if !ok {
		c.Status(http.StatusBadRequest)
		return
	}
	expires, err := strconv.ParseInt(c.Query("expires"), 10, 64)
	if err != nil || time.Now().Unix() > expires {
		c.Status(http.StatusUnauthorized)
		return
	}
	expected := s.uploadSignature(cleanPath, expires)
	provided, err := hex.DecodeString(c.Query("signature"))
	expectedBytes, decodeErr := hex.DecodeString(expected)
	if err != nil || decodeErr != nil || !hmac.Equal(expectedBytes, provided) {
		c.Status(http.StatusUnauthorized)
		return
	}
	c.File(filepath.Join("uploads", filepath.FromSlash(cleanPath)))
}

func (s *ServerModel) uploadSignature(path string, expires int64) string {
	mac := hmac.New(sha256.New, []byte(s.Config.JWT.Secret))
	_, _ = mac.Write([]byte(path + "|" + strconv.FormatInt(expires, 10)))
	return hex.EncodeToString(mac.Sum(nil))
}

func safeUploadPath(value string) (string, bool) {
	value = strings.TrimPrefix(strings.ReplaceAll(value, "\\", "/"), "/")
	nativePath := filepath.Clean(filepath.FromSlash(value))
	if filepath.IsAbs(nativePath) || filepath.VolumeName(nativePath) != "" {
		return "", false
	}
	cleaned := filepath.ToSlash(nativePath)
	if cleaned == "." || cleaned == "" || strings.HasPrefix(cleaned, "../") || strings.Contains(cleaned, "/../") {
		return "", false
	}
	return cleaned, true
}

func escapeUploadPath(path string) string {
	segments := strings.Split(path, "/")
	for index := range segments {
		segments[index] = url.PathEscape(segments[index])
	}
	return strings.Join(segments, "/")
}

func (s *ServerModel) spaFallback(c *gin.Context) {
	path := c.Request.URL.Path

	if strings.HasPrefix(path, "/api") {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}

	if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
		c.Status(http.StatusNotFound)
		return
	}

	if path != "/" && path != "" {
		filePath := filepath.Join(webDir, filepath.Clean(strings.TrimPrefix(path, "/")))
		if info, err := os.Stat(filePath); err == nil && !info.IsDir() {
			c.File(filePath)
			return
		}
	}

	indexPath := filepath.Join(webDir, "index.html")
	if _, err := os.Stat(indexPath); err != nil {
		c.String(http.StatusNotFound, "frontend build not found: run npm run build in frontend")
		return
	}

	c.File(indexPath)
}
