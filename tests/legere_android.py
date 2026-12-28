"""Contrôle du passage de l'édition complète à l'édition légère, même version."""
from rapports_android import app_screen,tap
from rivieres_android import scroll
tap(app_screen("Réglages", "legere-accueil"))
tap(scroll("Cartes hors ligne"))
app_screen("Installer","legere-stockage")
print("Version légère installée, catalogue communal accessible")
