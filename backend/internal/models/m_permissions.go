package models

type Permission struct {
	ID      int64  `json:"id"`
	Route   string `json:"route"`
	Comment string `json:"comment"`
	IsFlag  bool   `json:"is_flag"`
}
