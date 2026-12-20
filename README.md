**Nombre completo:** Izan Fernández Martín\
**Curso:** 2ºDAW\
**Asignatura:** Desarrollo en entorno servidor\
**Centro:** U-tad

# Red social – API REST

API REST de una mini red social de vídeos hecha con **Express 5** y **MongoDB (Mongoose)**, con autenticación JWT, validación de datos, borrado lógico, logs, avisos a Slack, documentación Swagger y tests con Jest.

## Puesta en marcha

Requiere Node 20.19 o superior.

```bash
pnpm install
cp .env.example .env   # rellenar las variables
pnpm create-user       # crea el primer usuario
pnpm dev               # desarrollo (se reinicia al guardar)
pnpm start             # ejecución normal
pnpm test              # tests (usan una base de datos en memoria)
```

| Variable | Uso |
|---|---|
| `PORT` | Puerto del servidor |
| `MONGODB_URI`, `DB_NAME` | Base de datos |
| `JWT_SECRET` | Secreto de los tokens (mínimo 32 caracteres) |
| `JWT_EXPIRES_IN` | Caducidad del token (`1h` por defecto) |
| `SLACK_WEBHOOK_URL` | *Incoming Webhook* donde llegan los errores >= 500 |

## Documentación

Con el servidor arrancado, en `http://localhost:3000/docs`. Haz login en `POST /users/login` y pega el token en **Authorize**.

## Permisos

| Recurso | Sin sesión | Con sesión |
|---|---|---|
| Usuarios | Solo login | Ver perfiles, registrar, editar y borrar tu cuenta |
| Vídeos | Ver los aptos para niños | Publicar, editar y borrar los tuyos |
| Comentarios | Leer | Comentar, responder, editar y borrar los tuyos |
| Likes | Número de likes | Dar y quitar; ver los tuyos y los de tus vídeos |
| Suscripciones | Número de suscriptores | Suscribirse; ver tus suscriptores y suscripciones |
| Visualizaciones | Nada | Registrar y gestionar las tuyas |

- Un vídeo con `kidsFriendly: false` es para mayores de edad: hace falta una sesión de un usuario de 18 años o más para interactuar con él.
- Todos los borrados son lógicos (campo `deletedAt`).
- Al borrar un vídeo se borran sus comentarios, likes y visualizaciones. Al borrar un usuario, también sus vídeos, suscripciones y todo lo que haya hecho.

## Seguridad

Contraseñas con bcrypt, tokens JWT con caducidad, comprobación del propietario en cada recurso (IDOR) y rechazo de campos no esperados.

## Logs

Se escriben en la terminal y en `logs/log-FECHA_Y_HORA.log` (uno por arranque):

```
[2026-01-31T18:30:00.000Z] [INFO] [VIDEOS] GET /videos 200 12ms
```

## Estructura

```
features/<recurso>/   modelo, validadores, controlador y rutas
middlewares/          autenticación, acceso a vídeos, validación y log de peticiones
utils/                logger, errores, Slack y permisos
docs/                 especificación Swagger
tests/                tests con Jest y Supertest
```
