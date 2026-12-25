package api

import (
	"net/http"
	"os"
	"path/filepath"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/logger"
)

// WipeData: faqat admin. Operatsion ma'lumot va yuklangan hujjatlarni tozalaydi.
func (s *ServerModel) WipeData(c *gin.Context) {
	if c.GetString("role") != "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "admin only"})
		return
	}
	if err := s.Store.Repo().WipeOperationalData(c.Request.Context()); err != nil {
		s.abortDB(c, err)
		return
	}
	for _, name := range []string{"zayavkas", "trackings", "warehouse-transfers"} {
		dir := filepath.Join("uploads", name)
		if err := os.RemoveAll(dir); err != nil {
			logger.Error().Err(err).Str("dir", dir).Msg("wipe: failed to remove uploads")
		}
		_ = os.MkdirAll(dir, 0o755)
	}
	logger.Info().Str("actor", s.currentUsername(c)).Msg("operational data wiped")
	c.JSON(http.StatusOK, gin.H{"ok": true})
}
