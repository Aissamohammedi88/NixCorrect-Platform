# 🚀 NixCorrect

**NixCorrect** est une plateforme de correction textuelle légère et performante, inspirée de Grammarly. Elle combine un moteur de correction local ultra-rapide en Python avec une interface moderne en HTML/CSS/JS, communiquant via une API JSON.

L'outil est conçu pour être **immédiatement opérationnel** : aucune installation de dépendances (`pip`) n'est requise.

## 📦 Installation et Lancement rapide

Le projet est fourni sous forme d'archive complète. 

1. Téléchargez et extrayez `NixCorrect-Platform.zip`.
2. Lancez l'application selon votre système :
   - **Linux / macOS** : `./start.sh`
   - **Windows** : `start.bat`
3. **Prérequis** : Python 3.8 ou supérieur.

L'application démarre un serveur local. Ouvrez votre navigateur à l'adresse indiquée pour accéder à l'interface.

## ✨ Fonctionnalités Clés

### 🎙️ Interaction Vocale Intégrée
- **Dictée Mains-Libres** : Un bouton « 🎙 DICTÉE » active l'écoute continue. Votre parole est transcrite et corrigée en temps réel directement dans l'éditeur.
- **Synthèse Vocale (TTS)** : Bouton « 🔊 Lire » avec un mode d'assistance activé par défaut qui lit chaque correction à voix haute en utilisant les voix neurales du système (marquées ✨) pour un rendu naturel.

### 🛠️ Interface "Style Grammarly"
L'expérience utilisateur est centrée sur l'apprentissage :
- **Sidebar de corrections** : Chaque erreur est présentée sous forme de carte.
- **Visualisation claire** : Affichage `Texte erroné (rouge barré)` $\rightarrow$ `Texte corrigé (vert)`.
- **Analyse pédagogique** : Chaque correction est accompagnée d'un badge de catégorie et d'une explication précise (ex: *"homophone : sa possessif vs ça démonstratif"* ou *"élision française manquante"*).

## 🧠 Le Moteur de Correction (Local & Ultra-rapide)

Le moteur est optimisé pour une latence quasi nulle (**~0,03 s par texte**) et fonctionne entièrement hors-ligne.

### Algorithme et Données
- **Logique** : Implémentation du correcteur de Norvig basé sur la distance d'édition (1-2) pondérée par la fréquence d'apparition des mots.
- **Support Multilingue** : 3 dictionnaires intégrés :
  - **Français** (1850 mots)
  - **Anglais** (1626 mots)
  - **Darija** (779 mots)

### Intelligence Linguistique
- **Règles avancées** : Gestion automatique des élisions (*l ecole* $\rightarrow$ *l'école*), corrections de dictée (*je v a* $\rightarrow$ *je vais à*), suppression des répétitions, et normalisation de la ponctuation/majuscules.
- **Spécificités Darija** : 
  - Détection automatique de la langue.
  - Conversion intelligente de l'**Arabizi** vers l'alphabet arabe (ex: *salam khoya labas* $\rightarrow$ *سلام خويا لاباس*).
  - Normalisation des caractères (harakat, tatweel, hamza).
- **Protection anti-faux positifs** : Liste de prénoms protégés, rejet des troncatures abusives et sécurité sur les mots très courts pour éviter les corrections erronées.

## ✅ Qualité et Tests

Le projet a subi une batterie de tests rigoureux pour garantir sa stabilité :
- **Tests Unitaires** : 23/23 tests validés (`python3 tests/test_corrector.py`), incluant 9 cas d'usage critiques.
- **Validation API** : Endpoints `/api/health` et `/api/correct` testés et validés via `curl`.
- **UI/UX** : Tests via navigateur headless confirmant l'absence d'erreurs JS et une compatibilité responsive totale (jusqu'à 375px).
- **Intégrité** : Cycle complet d'extraction ZIP $\rightarrow$ Lancement $\rightarrow$ Correction vérifié.

## ⚠️ Limites et Évolutions

- **Dépendance Vocale** : La dictée utilise l'API Web Speech du navigateur. Elle nécessite donc **Chrome ou Edge** et une connexion internet pour le moteur de reconnaissance vocale. La correction textuelle, elle, reste 100% offline.
- **Dictionnaires** : Le moteur ne "devine" pas les mots inconnus en Darija pour éviter les erreurs ; l'usage de lettres arabes est recommandé pour une précision maximale.
- **Extensibilité** : Les dictionnaires peuvent être enrichis manuellement en ajoutant des mots (un par ligne) dans les fichiers `data/*.txt`.
voici comment lancer rapidement cd "$HOME/NixCorrect"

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
