# Signakit : studio de signatures email + extension Chrome
set shell := ["bash", "-cu"]

default:
    @just --list

# Installe les dépendances
setup:
    npm install

# Lance le studio sur http://localhost:3000
dev:
    npm run dev

# Vérifie les types puis compile
build:
    npm run lint && npm run build

# Empaquette l'extension dans dist/signakit-extension.zip
ext-pack:
    mkdir -p dist && rm -f dist/signakit-extension.zip
    cd chrome-extension && zip -qr ../dist/signakit-extension.zip . -x "*.DS_Store"
    @echo "dist/signakit-extension.zip"

# Chemin du dossier à charger dans chrome://extensions
ext-path:
    @echo "$(pwd)/chrome-extension"

# Prépare l'installation : ouvre chrome://extensions et montre le dossier dans le Finder
ext:
    open -R "$(pwd)/chrome-extension"
    open -a "Google Chrome" "chrome://extensions"
    @echo "Activez « Mode développeur », puis glissez le dossier chrome-extension sur la page."
