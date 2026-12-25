package api

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

var zayavkaDocumentTypes = []string{
	"photo",
	"ci_pl",
	"export_declaration",
	"cmp",
	"customs_additional",
	"tender_docs",
}

func isAllowedZayavkaDocumentType(value string) bool {
	for _, item := range zayavkaDocumentTypes {
		if item == value {
			return true
		}
	}
	return false
}

func isAllowedDocumentUpload(documentType, contentType, ext string) bool {
	if documentType == "customs_additional" || documentType == "tender_docs" {
		return true
	}
	isImage := strings.HasPrefix(contentType, "image/")
	isPDF := contentType == "application/pdf" || ext == ".pdf"
	return isImage || isPDF
}

func listZayavkaFilesByDocumentType(id int64) map[string][]string {
	result := make(map[string][]string, len(zayavkaDocumentTypes))
	for _, docType := range zayavkaDocumentTypes {
		result[docType] = make([]string, 0)
		dir := filepath.Join("uploads", "zayavkas", strconv.FormatInt(id, 10), docType)
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}
			relativePath := filepath.ToSlash(filepath.Join("zayavkas", strconv.FormatInt(id, 10), docType, entry.Name()))
			result[docType] = append(result[docType], relativePath)
		}
	}
	return result
}

func (s *ServerModel) CreateZayavka(c *gin.Context) {
	var request models.CreateZayavkaRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)
	request.Type = strings.TrimSpace(request.Type)
	request.GeneralName = strings.TrimSpace(request.GeneralName)
	request.SupplierName = strings.TrimSpace(request.SupplierName)
	request.ReceiverName = strings.TrimSpace(request.ReceiverName)
	if request.GeneralName == "" || request.SupplierName == "" || request.ReceiverName == "" ||
		request.RegionID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	ok, err := s.Store.Repo().YurTypeExistsByName(c.Request.Context(), request.Type)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "yur type not found"})
		return
	}

	zayavka, err := s.Store.Repo().CreateZayavka(c.Request.Context(), request, createdBy)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusBadRequest, gin.H{"error": "measurement unit or region not found"})
			return
		}
		if err == store.ErrInvalidCargoReadyAt {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cargo ready at"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"zayavka": zayavka})
}

func (s *ServerModel) UpdateZayavka(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	var request models.CreateZayavkaRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	request.Type = strings.TrimSpace(request.Type)
	request.GeneralName = strings.TrimSpace(request.GeneralName)
	request.SupplierName = strings.TrimSpace(request.SupplierName)
	request.ReceiverName = strings.TrimSpace(request.ReceiverName)
	if request.GeneralName == "" || request.SupplierName == "" || request.ReceiverName == "" ||
		request.RegionID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	ok, err := s.Store.Repo().YurTypeExistsByName(c.Request.Context(), request.Type)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "yur type not found"})
		return
	}
	zayavka, err := s.Store.Repo().UpdateZayavka(c.Request.Context(), id, request)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrZayavkaNotFound):
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		case errors.Is(err, store.ErrZayavkaLocked):
			c.JSON(http.StatusConflict, gin.H{"error": "zayavka locked after loading started"})
		case errors.Is(err, sql.ErrNoRows):
			c.JSON(http.StatusBadRequest, gin.H{"error": "measurement unit or region not found"})
		case errors.Is(err, store.ErrInvalidCargoReadyAt):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cargo ready at"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, gin.H{"zayavka": zayavka})
}

// UpdateZayavkaNames — yuk ortilgandan keyin faqat nom/model/izoh tahrirlash (alohida ruxsat bilan).
func (s *ServerModel) UpdateZayavkaNames(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	var request struct {
		CargoItems []models.ZayavkaCargoItemInput `json:"cargo_items" binding:"required,min=1,dive"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	zayavka, err := s.Store.Repo().UpdateZayavkaCargoNames(c.Request.Context(), id, request.CargoItems)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrZayavkaNotFound):
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		case errors.Is(err, store.ErrZayavkaCargoItemNotFound):
			c.JSON(http.StatusBadRequest, gin.H{"error": "cargo item not found in zayavka"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, gin.H{"zayavka": zayavka})
}

func (s *ServerModel) ActiveZayavkas(c *gin.Context) {
	forTracking := c.Query("for_tracking") == "1" || c.Query("for_tracking") == "true"
	var (
		items []models.Zayavka
		err   error
	)
	if forTracking {
		items, err = s.Store.Repo().ListZayavkasForTracking(c.Request.Context())
	} else {
		items, err = s.Store.Repo().ListActiveZayavkas(c.Request.Context())
	}
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"zayavkas": items})
}

func (s *ServerModel) ZayavkaDetail(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	zayavka, err := s.Store.Repo().GetZayavkaByID(c.Request.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	documents, err := s.Store.Repo().GetZayavkaVehicleDocuments(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	cargoItems, err := s.Store.Repo().GetZayavkaCargoItems(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"zayavka":           zayavka,
		"vehicle_documents": documents,
		"cargo_items":       cargoItems,
		"files":             listZayavkaFilesByDocumentType(id),
	})
}

func (s *ServerModel) ZayavkaExceptionsList(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().ZayavkaExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		return
	}

	var cargoItemID int64
	if rawCargo := strings.TrimSpace(c.Query("cargo_item_id")); rawCargo != "" {
		parsedCargo, err := strconv.ParseInt(rawCargo, 10, 64)
		if err != nil || parsedCargo <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		cargoItemID = parsedCargo
	}

	openOnly := strings.EqualFold(strings.TrimSpace(c.Query("open_only")), "1") ||
		strings.EqualFold(strings.TrimSpace(c.Query("open_only")), "true")

	items, err := s.Store.Repo().ListZayavkaExceptions(
		c.Request.Context(),
		id,
		cargoItemID,
		openOnly,
	)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"exceptions": items})
}

func (s *ServerModel) ZayavkaAlertsList(c *gin.Context) {
	alerts, err := s.Store.Repo().ListZayavkaAlerts(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, alerts)
}

func (s *ServerModel) ZayavkaCargoItemDetail(c *gin.Context) {
	zayavkaID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || zayavkaID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	cargoItemID, err := strconv.ParseInt(c.Param("cargoItemId"), 10, 64)
	if err != nil || cargoItemID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().ZayavkaExists(c.Request.Context(), zayavkaID)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		return
	}

	detail, err := s.Store.Repo().GetZayavkaCargoItemDetail(
		c.Request.Context(),
		zayavkaID,
		cargoItemID,
	)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "cargo item not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, detail)
}

func (s *ServerModel) UploadZayavkaDocuments(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().ZayavkaExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		return
	}

	documentType := strings.TrimSpace(strings.ToLower(c.PostForm("document_type")))
	if !isAllowedZayavkaDocumentType(documentType) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid document type"})
		return
	}

	form, err := c.MultipartForm()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	files := form.File["images"]
	if len(files) == 0 {
		files = form.File["ram_images"]
	}
	if len(files) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no files uploaded"})
		return
	}

	dir := filepath.Join("uploads", "zayavkas", strconv.FormatInt(id, 10), documentType)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		s.abortDB(c, err)
		return
	}

	saved := make([]string, 0, len(files))
	for index, file := range files {
		contentType := strings.ToLower(file.Header.Get("Content-Type"))
		ext := strings.ToLower(filepath.Ext(file.Filename))
		if !isAllowedDocumentUpload(documentType, contentType, ext) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "only image or pdf allowed"})
			return
		}

		filename := filepath.Base(file.Filename)
		filename = strings.ReplaceAll(filename, " ", "_")
		finalName := fmt.Sprintf("%d_%d_%s", time.Now().UnixNano(), index, filename)
		dst := filepath.Join(dir, finalName)
		if err := c.SaveUploadedFile(file, dst); err != nil {
			s.abortDB(c, err)
			return
		}

		relativePath := filepath.ToSlash(filepath.Join("zayavkas", strconv.FormatInt(id, 10), documentType, finalName))
		saved = append(saved, relativePath)
	}

	c.JSON(http.StatusOK, gin.H{
		"message":       "documents uploaded",
		"document_type": documentType,
		"files":         saved,
	})
}

func (s *ServerModel) DeleteZayavkaDocument(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().ZayavkaExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		return
	}

	var request struct {
		Path string `json:"path"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	cleanPath := filepath.ToSlash(strings.TrimSpace(request.Path))
	cleanPath = strings.TrimPrefix(cleanPath, "/")
	prefix := fmt.Sprintf("zayavkas/%d/", id)
	if cleanPath == "" || strings.Contains(cleanPath, "..") || !strings.HasPrefix(cleanPath, prefix) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}

	parts := strings.Split(cleanPath, "/")
	if len(parts) != 4 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}
	documentType := parts[2]
	if !isAllowedZayavkaDocumentType(documentType) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid document type"})
		return
	}

	fullPath := filepath.Join("uploads", filepath.FromSlash(cleanPath))
	info, err := os.Stat(fullPath)
	if err != nil || info.IsDir() {
		c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
		return
	}
	if err := os.Remove(fullPath); err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "document deleted",
		"path":      cleanPath,
		"documents": listZayavkaFilesByDocumentType(id),
	})
}

func (s *ServerModel) ZayavkaDocuments(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().ZayavkaExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"documents": listZayavkaFilesByDocumentType(id)})
}
