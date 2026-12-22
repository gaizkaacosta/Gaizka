#!/usr/bin/env bash
# =====================================================================
#  desplegar.sh
#  Publica la web personal de Gaizka en el VPS. Se ejecuta EN EL SERVIDOR.
#
#  Uso:
#    sudo bash desplegar.sh <dominio>/<carpeta>    dentro de un dominio que ya tiene HTTPS
#    sudo bash desplegar.sh <dominio>              con dominio propio
#
#  Ejemplo:
#    sudo bash desplegar.sh vps-8268b744.vps.ovh.net/gaizka
#
#  Sirve para instalarla y también para actualizarla: primero haces
#  git push desde tu PC y después lo ejecutas otra vez.
#
#  Qué hace:
#    1. Descarga el código de GitHub (o lo actualiza).
#    2. Crea la base de datos y su usuario. Si ya existen, no los toca.
#    3. Comprueba que PHP puede conectarse a MySQL.
#    4. Configura Apache. La web es pública: no lleva contraseña.
#    5. Comprueba que la web y el formulario responden.
#
#  No toca las otras webs del servidor. Si Apache no acepta la
#  configuración nueva, la quita y deja todo como estaba.
# =====================================================================

# -e: se para al primer error. -u: falla si una variable no existe.
# pipefail: si falla un trozo de a | b, cuenta como fallo.
set -euo pipefail

NOMBRE="gaizka-web"
REPO="https://github.com/gaizkaacosta/Gaizka.git"   # es público: no necesita clave
CARPETA="/var/www/$NOMBRE"
USUARIO="ubuntu"                                    # dueño de los archivos
BD="gaizka_web"
BD_USUARIO="gaizka_web_app"

function paso() { echo; echo "==> $1"; }
function ok() { echo "    [ok] $1"; }
function fallo() { echo "    [ERROR] $1" >&2; exit 1; }
# git se ejecuta como tu usuario, no como root, para que los archivos sean tuyos
function como_usuario() { sudo -u "$USUARIO" -H "$@"; }

# ---------------------------------------------------------------------
# 0. Datos de entrada
# ---------------------------------------------------------------------
[[ "$(id -u)" -eq 0 ]] || fallo "Ejecútalo con sudo"
[[ $# -eq 1 ]] || fallo "Uso: sudo bash desplegar.sh <dominio>/<carpeta>  o  <dominio>"

DOMINIO="${1%%/*}"      # lo que hay delante de la primera /
RUTA=""
if [[ "$1" == */* ]]; then
  RUTA="${1#*/}"        # lo que hay detrás
  RUTA="${RUTA%/}"
fi
# Estos valores acaban en la configuración de Apache: solo caracteres normales
[[ "$DOMINIO" =~ ^[A-Za-z0-9.-]+$ ]] || fallo "Dominio no válido: $DOMINIO"
[[ -z "$RUTA" || "$RUTA" =~ ^[A-Za-z0-9_-]+$ ]] || fallo "Carpeta no válida: $RUTA"
if [[ -n "$RUTA" && ! -d "/etc/letsencrypt/live/$DOMINIO" ]]; then
  fallo "$DOMINIO no tiene HTTPS todavía"
fi

# ---------------------------------------------------------------------
paso "1. Código en $CARPETA"
if [[ -d "$CARPETA/.git" ]]; then
  # --ff-only: si alguien ha cambiado algo a mano en el servidor, se para y avisa
  como_usuario git -C "$CARPETA" pull --ff-only
else
  install -d -o "$USUARIO" -g www-data "$CARPETA"
  como_usuario git clone "$REPO" "$CARPETA"
fi
for archivo in index.html api/mensajes.php database/schema.sql; do
  [[ -f "$CARPETA/$archivo" ]] || fallo "Falta $archivo. ¿Has subido la web nueva a GitHub?"
done
# Tú puedes escribir, Apache (www-data) solo leer y los demás nada
chown -R "$USUARIO:www-data" "$CARPETA"
chmod -R u+rwX,g+rX,g-w,o-rwx "$CARPETA"
find "$CARPETA" -type d -exec chmod g+s {} +
ok "Código al día: $(como_usuario git -C "$CARPETA" log -1 --format='%h %s')"

# ---------------------------------------------------------------------
paso "2. Base de datos"
# schema.sql usa IF NOT EXISTS: crea lo que falte y no borra nada
mysql < "$CARPETA/database/schema.sql"
ok "Base de datos $BD lista"

CONFIG="$CARPETA/api/config.php"
if [[ -f "$CONFIG" ]]; then
  ok "config.php ya existe, no lo toco"
else
  # Contraseña aleatoria. No se muestra: va directa a MySQL y a config.php.
  CLAVE="$(openssl rand -hex 24)"
  # Por la entrada estándar, para que no salga en la lista de procesos
  mysql <<EOF
CREATE USER IF NOT EXISTS '$BD_USUARIO'@'localhost' IDENTIFIED BY '$CLAVE';
ALTER USER '$BD_USUARIO'@'localhost' IDENTIFIED BY '$CLAVE';
GRANT SELECT, INSERT, UPDATE, DELETE ON $BD.* TO '$BD_USUARIO'@'localhost';
EOF
  # Se crea ya con permisos cerrados y luego se le escribe la clave
  install -o "$USUARIO" -g www-data -m 640 /dev/null "$CONFIG"
  sed "s/CAMBIA_ESTA_CLAVE/$CLAVE/" "$CARPETA/api/config.example.php" > "$CONFIG"
  unset CLAVE
  ok "Usuario $BD_USUARIO y config.php creados"
fi

# ---------------------------------------------------------------------
paso "3. Conexión de PHP con MySQL"
sudo -u www-data php -r '
  mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
  $bd = (require $argv[1])["bd"];
  try {
    $cn = new mysqli($bd["host"], $bd["usuario"], $bd["clave"], $bd["nombre"], $bd["puerto"]);
    $total = $cn->query("SELECT COUNT(*) FROM mensajes")->fetch_row()[0];
    echo "    [ok] Conecta. Mensajes guardados: $total\n";
  } catch (mysqli_sql_exception $e) {
    fwrite(STDERR, "    " . $e->getMessage() . "\n");
    exit(1);
  }' "$CONFIG" || fallo "PHP no puede conectarse. Revisa $CONFIG"

# ---------------------------------------------------------------------
paso "4. Apache"
if [[ -n "$RUTA" ]]; then
  # Dentro de un dominio que ya existe: solo se añade la carpeta
  TIPO="conf"
  ARCHIVO="/etc/apache2/conf-available/$NOMBRE.conf"
  CONTENIDO="# Web personal de Gaizka: https://$DOMINIO/$RUTA/
Alias \"/$RUTA\" \"$CARPETA\"
<Directory \"$CARPETA\">
    Options -Indexes +FollowSymLinks
    AllowOverride All
    SSLRequireSSL
    Require all granted
</Directory>
<Directory \"$CARPETA/.git\">
    Require all denied
</Directory>"
else
  TIPO="site"
  ARCHIVO="/etc/apache2/sites-available/$NOMBRE.conf"
  CONTENIDO="# Web personal de Gaizka: $DOMINIO
<VirtualHost *:80>
    ServerName $DOMINIO
    DocumentRoot $CARPETA
    <Directory $CARPETA>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
    <Directory $CARPETA/.git>
        Require all denied
    </Directory>
    ErrorLog \${APACHE_LOG_DIR}/$NOMBRE-error.log
    CustomLog \${APACHE_LOG_DIR}/$NOMBRE-access.log combined
</VirtualHost>"
fi

if [[ -f "$ARCHIVO" ]] && ! grep -qF "$DOMINIO${RUTA:+/$RUTA/}" "$ARCHIVO"; then
  fallo "$ARCHIVO ya existe con otra dirección. Míralo antes de seguir."
elif [[ -f "$ARCHIVO" ]]; then
  ok "Ya estaba configurado"
else
  echo "$CONTENIDO" > "$ARCHIVO"
  "a2en$TIPO" -q "$NOMBRE"
  if ! apache2ctl configtest; then
    "a2dis$TIPO" -q "$NOMBRE"
    rm "$ARCHIVO"
    fallo "Apache no acepta la configuración. La he quitado y las otras webs siguen igual."
  fi
  systemctl reload apache2
  ok "Configurado"
fi

# ---------------------------------------------------------------------
paso "5. Comprobar la web"
# Con dominio propio, la primera vez todavía no hay HTTPS
PROTOCOLO="https"; PUERTO=443
if [[ ! -d "/etc/letsencrypt/live/$DOMINIO" ]]; then PROTOCOLO="http"; PUERTO=80; fi
DIRECCION="$PROTOCOLO://$DOMINIO${RUTA:+/$RUTA}/"

# Devuelve el código de respuesta. --resolve pregunta a este mismo servidor.
function codigo() {
  curl -s -o /dev/null -w '%{http_code}' --max-time 10 --resolve "$DOMINIO:$PUERTO:127.0.0.1" "$DIRECCION$1" || true
}
function comprobar() {
  local respuesta
  respuesta="$(codigo "$1")"
  [[ "$respuesta" == "$2" ]] || fallo "$DIRECCION$1 responde $respuesta y esperaba $2. Mira: sudo tail /var/log/apache2/*error.log"
  ok "$3"
}
comprobar ""                    200 "La web responde"
comprobar "api/mensajes.php"    405 "El formulario responde (405: solo acepta envíos)"
comprobar "api/config.php"      403 "La contraseña no se puede ver"
comprobar "database/schema.sql" 403 "La base de datos no se puede ver"

echo
echo "Lista: $DIRECCION"
if [[ "$PROTOCOLO" == "http" ]]; then
  echo "Falta el HTTPS. No uses el formulario hasta ejecutar:"
  echo "  sudo certbot --apache -d $DOMINIO --redirect"
fi
