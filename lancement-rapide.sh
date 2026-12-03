cd "$HOME/NixCorrect"

# 1. Déplacer les fichiers du sous-dossier vers la racine de NixCorrect
mv NixCorrect-Platform/* . 2>/dev/null || true

# 2. Afficher les instructions officielles de ton petit frère
echo "=== LISEZMOI ==="
cat LISEZMOI.txt 2>/dev/null || cat README* 2>/dev/null || true

# 3. Exécuter les tests du moteur
echo -e "\n=== TESTS DU MOTEUR ==="
python3 test_corrector.py 2>/dev/null || python3 tests/test_corrector.py 2>/dev/null || true

# 4. Lancer l'application
echo -e "\n=== DÉMARRAGE DE NIXCORRECT ==="
chmod +x start.sh 2>/dev/null || true
./start.sh
