#!/bin/sh
set -eu
python scripts/bootstrap_models.py
exec node server.js
