from fastapi import HTTPException

from . import db


class Resources:
    def __init__(self, store: db.Store):
        self.store = store

    def require(self, table, id):
        row = self.store.get(table, id)
        if row is None:
            raise HTTPException(404, "Resource not found")
        return row

    def result_rows(self, id):
        return self.store.list(db.results, experiment_id=id)
