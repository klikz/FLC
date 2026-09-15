package store

import "database/sql"

type Store struct {
	db   *sql.DB
	repo *Repo
}

func New(db *sql.DB) *Store {
	return &Store{db: db}
}

func (s *Store) DB() *sql.DB {
	return s.db
}

func (s *Store) Repo() *Repo {
	if s.repo == nil {
		s.repo = &Repo{store: s}
	}
	return s.repo
}

type Repo struct {
	store *Store
}
