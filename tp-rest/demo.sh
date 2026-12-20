#!/bin/sh
# Démonstration de l'API. Lancer d'abord : npm start
B=${BASE:-http://localhost:8080/api/cours}
run() { echo; echo "### $1"; shift; curl -s -i "$@" | grep -Ei '^(HTTP|Location|Link|X-Total|\{|\[)'; echo; }
J='Content-Type: application/json'
P='Content-Type: application/json-patch+json'
run "POST (201)" -X POST $B -H "$J" -d '{"titre":"Architecture Logicielle","enseignant":"Dr. Somda","volumeHoraire":24,"actif":true}'
run "GET liste (200)" $B
run "GET détail (200)" $B/1
run "PUT (200)" -X PUT $B/1 -H "$J" -d '{"id":1,"titre":"Services Web Avancés","enseignant":"Dr. Somda","volumeHoraire":36,"actif":true}'
run "PATCH (200)" -X PATCH $B/1 -H "$P" -d '[{"op":"replace","path":"/volumeHoraire","value":40},{"op":"replace","path":"/actif","value":false}]'
run "Pagination (200)" "$B?page=1&limit=1"
run "JSON invalide (400)" -X POST $B -H "$J" -d '{"titre":'
run "volumeHoraire négatif (400)" -X POST $B -H "$J" -d '{"titre":"X","enseignant":"Y","volumeHoraire":-5,"actif":true}'
run "Test JSON Patch échoué (409)" -X PATCH $B/1 -H "$P" -d '[{"op":"test","path":"/titre","value":"Autre"}]'
run "Mauvais Content-Type (415)" -X PATCH $B/1 -H "$J" -d '{}'
run "Accept non supporté (406)" $B -H "Accept: text/html"
run "DELETE (204)" -X DELETE $B/2
run "GET supprimé (404)" $B/2
