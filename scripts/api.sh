#!/bin/bash
# api.sh METHOD /path [jsonfile | inline JSON]. Needs OMNIUM_API_CLIENT_ID and OMNIUM_API_CLIENT_SECRET.
# OMNIUM_ENV (dev, test, prod) picks the host, default dev; OMNIUM_API_BASE overrides it.
case "${OMNIUM_ENV:-dev}" in dev) HOST=https://apidev.omnium.no ;; test) HOST=https://apitest.omnium.no ;; prod) HOST=https://api.omnium.no ;; *) echo "OMNIUM_ENV must be dev, test or prod" >&2; exit 2 ;; esac
BASE="${OMNIUM_API_BASE:-$HOST}"
T=$(curl -s -G -X POST "$BASE/api/Token" --data-urlencode "clientId=$OMNIUM_API_CLIENT_ID" --data-urlencode "clientSecret=$OMNIUM_API_CLIENT_SECRET" --data-urlencode "Grant_type=client_credentials" | tr -d '"')
if [ -z "$3" ]; then curl -s -w "\nHTTP %{http_code}\n" -X "$1" "$BASE$2" -H "Authorization: Bearer $T"
elif [ -f "$3" ]; then curl -s -w "\nHTTP %{http_code}\n" -X "$1" "$BASE$2" -H "Authorization: Bearer $T" -H "Content-Type: application/json" --data @"$3"
else curl -s -w "\nHTTP %{http_code}\n" -X "$1" "$BASE$2" -H "Authorization: Bearer $T" -H "Content-Type: application/json" --data "$3"; fi
