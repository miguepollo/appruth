rm appruth_1.2.4_all.deb
sudo nala purge appruth -y
./build-deb.sh
sudo dpkg -i appruth_1.2.4_all.deb
sudo apt-get install -f -y # Por si falta dependencias

