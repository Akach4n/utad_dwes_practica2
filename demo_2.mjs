// Demo para grabar el video de prueba

import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

process.env.DB_NAME = "red_social_video";
process.env.LOG_SILENT = "true";

const load = (file) => import(pathToFileURL(path.resolve(file)).href);
const { default: app } = await load("app.js");
const { connectDB } = await load("config/db.js");
const { logFile } = await load("utils/logger.js");
const { default: User } = await load("features/users/users.model.js");
const { default: Video } = await load("features/videos/videos.model.js");
const { default: Comment } = await load("features/comments/comments.model.js");

await connectDB();
const server = app.listen(0);
const base = `http://localhost:${server.address().port}`;
const DELAY = Number(process.env.DEMO_DELAY ?? 350);
let failures = 0;

const title = (text) => console.log(`\n\x1b[1;36m── ${text} ──\x1b[0m`);

// Lanza una petición y muestra si responde lo esperado
const call = async (label, expected, method, url, { token, body } = {}) => {
	const res = await fetch(base + url, {
		method,
		headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
		body: body && JSON.stringify(body),
	});
	const ok = res.status === expected;
	if (!ok) failures++;
	console.log(`${ok ? "\x1b[32m✔" : "\x1b[31m✘"} ${res.status}\x1b[0m  ${method.padEnd(6)} ${label}`);
	await sleep(DELAY);
	return res.status === 204 ? null : res.json();
};

// Datos distintos en cada ejecución para poder repetir la grabación
const run = Date.now().toString().slice(-6);
const person = (name, birthDate) => ({
	userName: `${name}${run}`,
	fullName: name,
	description: "Demo",
	email: `${name}${run}@test.com`,
	password: "password123",
	birthDate,
});
const login = async (data, label) =>
	(await call(label, 200, "POST", "/users/login", { body: { email: data.email, password: data.password } })).token;
const idOf = (token) => JSON.parse(Buffer.from(token.split(".")[1], "base64url")).sub;

title("Usuarios");
const adultData = person("adulto", "1995-01-01");
const minorData = person("menor", "2015-01-01");
await User.create(adultData); // el primer usuario no se puede crear desde la API
const adult = await login(adultData, "login");
await call("listar sin token", 401, "GET", "/users");
await call("registrar un menor", 201, "POST", "/users", { token: adult, body: minorData });
await call("registro con datos mal", 400, "POST", "/users", { token: adult, body: { userName: "x" } });
const minor = await login(minorData, "login del menor");
await call("listar usuarios", 200, "GET", "/users", { token: adult });
await call("ver un usuario", 200, "GET", `/users/${idOf(minor)}`, { token: adult });
await call("editar mi usuario", 200, "PUT", `/users/${idOf(adult)}`, {
	token: adult,
	body: { description: "Editado" },
});
await call("editar el usuario de otro", 403, "PUT", `/users/${idOf(adult)}`, {
	token: minor,
	body: { description: "x" },
});

title("Vídeos");
const videoData = {
	title: "Video",
	description: "Demo",
	thumbnail: "https://example.com/a.png",
	url: "https://example.com/a.mp4",
};
const kids = (
	await call("publicar vídeo para niños", 201, "POST", "/videos", {
		token: adult,
		body: { ...videoData, kidsFriendly: true },
	})
)._id;
const grown = (
	await call("publicar vídeo para adultos", 201, "POST", "/videos", {
		token: adult,
		body: { ...videoData, kidsFriendly: false },
	})
)._id;
await call("todos los vídeos", 200, "GET", "/videos");
await call("por ID", 200, "GET", `/videos/${kids}`);
await call("por autor", 200, "GET", `/videos/author/${idOf(adult)}`);
await call("adultos sin sesión", 401, "GET", `/videos/${grown}`);
await call("adultos siendo menor", 403, "GET", `/videos/${grown}`, { token: minor });
await call("editar mi vídeo", 200, "PUT", `/videos/${kids}`, { token: adult, body: { title: "Nuevo" } });
await call("editar el vídeo de otro", 403, "PUT", `/videos/${kids}`, { token: minor, body: { title: "x" } });

title("Comentarios");
const comment = (
	await call("comentar", 201, "POST", "/comments", { token: minor, body: { text: "Hola", video: kids } })
)._id;
await call("responder", 201, "POST", "/comments", {
	token: adult,
	body: { text: "Buenas", video: kids, parent: comment },
});
await call("comentarios del vídeo", 200, "GET", `/comments/video/${kids}`);
await call("comentarios de un usuario", 200, "GET", `/comments/user/${idOf(minor)}`);
await call("editar mi comentario", 200, "PUT", `/comments/${comment}`, { token: minor, body: { text: "Editado" } });
await call("borrar el comentario de otro", 403, "DELETE", `/comments/${comment}`, { token: adult });

title("Likes");
await call("dar like", 201, "POST", "/likes", { token: minor, body: { video: kids } });
await call("número de likes (sin sesión)", 200, "GET", `/likes/video/${kids}/count`);
await call("likes de mi vídeo", 200, "GET", `/likes/video/${kids}`, { token: adult });
await call("mis likes", 200, "GET", `/likes/user/${idOf(minor)}`, { token: minor });
await call("likes de otro usuario", 403, "GET", `/likes/user/${idOf(minor)}`, { token: adult });
await call("quitar like", 204, "DELETE", `/likes/video/${kids}`, { token: minor });
await call("volver a dar like", 201, "POST", "/likes", { token: minor, body: { video: kids } });

title("Suscripciones y visualizaciones");
const sub = (await call("suscribirse", 201, "POST", "/subscriptions", { token: minor, body: { channel: idOf(adult) } }))
	._id;
await call("mis suscriptores", 200, "GET", "/subscriptions/subscribers", { token: adult });
await call("mis suscripciones", 200, "GET", "/subscriptions/subscribed", { token: minor });
await call("número de suscriptores", 200, "GET", `/subscriptions/count/${idOf(adult)}`);
await call("activar aviso", 200, "PUT", `/subscriptions/${sub}`, { token: minor, body: { reminder: true } });
await call("cancelar suscripción", 204, "DELETE", `/subscriptions/${sub}`, { token: minor });
const view = (await call("registrar visualización", 201, "POST", "/views", { token: minor, body: { video: kids } }))
	._id;
await call("mis visualizaciones", 200, "GET", "/views", { token: minor });
await call("ver una visualización", 200, "GET", `/views/${view}`, { token: minor });
await call("editar visualización", 200, "PUT", `/views/${view}`, { token: minor, body: { day: "2026-01-01" } });
await call("borrar visualización", 204, "DELETE", `/views/${view}`, { token: minor });

title("Borrado lógico");
await call("borrar mi comentario", 204, "DELETE", `/comments/${comment}`, { token: minor });
await call("borrar vídeo (y lo relacionado)", 204, "DELETE", `/videos/${kids}`, { token: adult });
await call("el vídeo ya no aparece", 404, "GET", `/videos/${kids}`);
await call("borrar usuario", 204, "DELETE", `/users/${idOf(minor)}`, { token: minor });

title("En la base de datos");
console.log("contraseña guardada:", (await User.findById(idOf(adult))).password);
console.log("vídeo deletedAt:    ", (await Video.findById(kids)).deletedAt.toISOString());
console.log("comentario deletedAt:", (await Comment.findById(comment)).deletedAt.toISOString());
await sleep(DELAY * 4);

title("Error 500 provocado -> aviso en Slack");
const find = Video.find;
Video.find = () => {
	throw new Error("Prueba para el video");
};
await call("fallo simulado de la base de datos", 500, "GET", "/videos");
Video.find = find;

title(`Log: ${path.relative(process.cwd(), logFile)}`);
console.log(fs.readFileSync(logFile, "utf8").trim().split("\n").slice(-5).join("\n"));
console.log(failures ? `\n${failures} comprobaciones han fallado` : "\nTodo correcto");

await sleep(2000); // deja que salga el aviso de Slack
server.close();
const { default: mongoose } = await import(pathToFileURL(path.resolve("node_modules/mongoose/index.js")).href);
await mongoose.disconnect();
process.exitCode = failures ? 1 : 0;
