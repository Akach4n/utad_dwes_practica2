// Documentación OpenAPI de la API, visible en /docs
const string = { type: "string" };
const boolean = { type: "boolean" };
const id = { type: "string", example: "665f1c2e9b1e8a0012345678" };
const date = { type: "string", format: "date", example: "2000-05-20" };
const url = { type: "string", format: "uri", example: "https://example.com/video.mp4" };

const object = (properties, required = Object.keys(properties), example) => ({ type: "object", properties, required, ...(example && { example }) });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

const user = {
	userName: string,
	fullName: string,
	description: string,
	email: { type: "string", format: "email" },
	password: { type: "string", minLength: 8 },
	birthDate: date,
};
const video = { title: string, description: string, thumbnail: url, url, kidsFriendly: boolean };

const errors = {
	400: "Datos no válidos",
	401: "Falta el token o no es válido",
	403: "No tienes permiso (recurso ajeno o vídeo para adultos)",
	404: "No encontrado",
	409: "Ya existe",
	500: "Error del servidor",
};

// auth: true = obligatoria, "optional" = solo para vídeos de adultos, false = pública
const endpoint = (tag, summary, { auth = true, body, status = 200, codes = [] } = {}) => ({
	tags: [tag],
	summary,
	...(auth === true && { security: [{ bearer: [] }] }),
	...(auth === "optional" && { security: [{}, { bearer: [] }] }),
	...(body && { requestBody: { required: true, content: { "application/json": { schema: ref(body) } } } }),
	responses: Object.fromEntries([
		[status, { description: status === 204 ? "Borrado" : "Correcto" }],
		...[...codes, 500].map((code) => [code, { description: errors[code] }]),
	]),
});

// Añade los parámetros de la URL a partir de la propia ruta
const withParams = (paths) =>
	Object.fromEntries(
		Object.entries(paths).map(([path, methods]) => {
			const parameters = [...path.matchAll(/{(\w+)}/g)].map(([, name]) => ({
				name,
				in: "path",
				required: true,
				schema: id,
			}));
			return [path, parameters.length ? { parameters, ...methods } : methods];
		}),
	);

const open = { auth: false };
const optional = "optional";

export const swaggerSpec = {
	openapi: "3.0.3",
	info: {
		title: "Red social de vídeos",
		version: "2.0.0",
		description: "Haz login en POST /users/login y pega el token en el botón Authorize.",
	},
	components: {
		securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
		schemas: {
			Login: object({ email: user.email, password: string }, undefined, { email: "izan@example.com", password: "password123" }),
			User: object(user, undefined, {
				userName: "lucia", fullName: "Lucía Gómez", description: "Viajes y fotografía",
				email: "lucia@example.com", password: "password123", birthDate: "1998-04-12",
			}),
			UserUpdate: object(user, [], { description: "Ahora también subo recetas" }),
			Video: object(video, undefined, {
				title: "Ruta por los Picos de Europa", description: "Tres días de senderismo",
				thumbnail: "https://example.com/picos.jpg", url: "https://example.com/picos.mp4", kidsFriendly: true,
			}),
			VideoUpdate: object(video, [], { title: "Ruta por los Picos de Europa (4K)" }),
			Comment: object({ text: string, video: id, parent: id }, ["text", "video"], { text: "¡Qué pasada de vídeo!", video: id.example }),
			CommentUpdate: object({ text: string }, undefined, { text: "¡Qué pasada de vídeo! Me apunto" }),
			Like: object({ video: id }),
			Subscription: object({ channel: id, reminder: boolean }, ["channel"], { channel: id.example, reminder: true }),
			SubscriptionUpdate: object({ reminder: boolean }, undefined, { reminder: true }),
			View: object({ video: id, day: date }, ["video"], { video: id.example, day: "2026-12-20" }),
			ViewUpdate: object({ day: date }, undefined, { day: "2026-12-19" }),
		},
	},
	paths: withParams({
		"/users/login": {
			post: endpoint("Users", "Iniciar sesión y obtener el token", { auth: false, body: "Login", codes: [400, 401] }),
		},
		"/users": {
			get: endpoint("Users", "Listar usuarios", { codes: [401] }),
			post: endpoint("Users", "Registrar un usuario", { body: "User", status: 201, codes: [400, 401, 409] }),
		},
		"/users/{id}": {
			get: endpoint("Users", "Obtener un usuario", { codes: [400, 401, 404] }),
			put: endpoint("Users", "Actualizar tu usuario", { body: "UserUpdate", codes: [400, 401, 403, 404, 409] }),
			delete: endpoint("Users", "Borrar tu usuario", { status: 204, codes: [400, 401, 403, 404] }),
		},
		"/videos": {
			get: endpoint("Videos", "Listar vídeos", { auth: optional, codes: [401] }),
			post: endpoint("Videos", "Publicar un vídeo", { body: "Video", status: 201, codes: [400, 401, 403] }),
		},
		"/videos/author/{userId}": {
			get: endpoint("Videos", "Vídeos de un autor", { auth: optional, codes: [400, 401, 404] }),
		},
		"/videos/{id}": {
			get: endpoint("Videos", "Obtener un vídeo", { auth: optional, codes: [400, 401, 403, 404] }),
			put: endpoint("Videos", "Actualizar un vídeo propio", { body: "VideoUpdate", codes: [400, 401, 403, 404] }),
			delete: endpoint("Videos", "Borrar un vídeo propio", { status: 204, codes: [400, 401, 403, 404] }),
		},
		"/comments": {
			post: endpoint("Comments", "Comentar o responder", { body: "Comment", status: 201, codes: [400, 401, 403, 404] }),
		},
		"/comments/video/{videoId}": {
			get: endpoint("Comments", "Comentarios de un vídeo con sus respuestas", {
				auth: optional,
				codes: [400, 401, 403, 404],
			}),
		},
		"/comments/user/{userId}": {
			get: endpoint("Comments", "Comentarios de un usuario", { auth: optional, codes: [400, 401, 404] }),
		},
		"/comments/{id}": {
			put: endpoint("Comments", "Editar un comentario propio", { body: "CommentUpdate", codes: [400, 401, 403, 404] }),
			delete: endpoint("Comments", "Borrar un comentario propio", { status: 204, codes: [400, 401, 403, 404] }),
		},
		"/likes": {
			post: endpoint("Likes", "Dar like a un vídeo", { body: "Like", status: 201, codes: [400, 401, 403, 404, 409] }),
		},
		"/likes/video/{videoId}": {
			get: endpoint("Likes", "Likes de un vídeo propio", { codes: [400, 401, 403, 404] }),
			delete: endpoint("Likes", "Quitar tu like de un vídeo", { status: 204, codes: [400, 401, 404] }),
		},
		"/likes/video/{videoId}/count": {
			get: endpoint("Likes", "Número de likes de un vídeo", { auth: optional, codes: [400, 401, 403, 404] }),
		},
		"/likes/user/{userId}": {
			get: endpoint("Likes", "Likes que has dado (solo tu ID)", { codes: [400, 401, 403] }),
		},
		"/subscriptions": {
			post: endpoint("Subscriptions", "Suscribirse a un canal", {
				body: "Subscription",
				status: 201,
				codes: [400, 401, 404, 409],
			}),
		},
		"/subscriptions/subscribers": { get: endpoint("Subscriptions", "Tus suscriptores", { codes: [401] }) },
		"/subscriptions/subscribed": { get: endpoint("Subscriptions", "Tus suscripciones", { codes: [401] }) },
		"/subscriptions/count/{userId}": {
			get: endpoint("Subscriptions", "Número de suscriptores de un usuario", { ...open, codes: [400, 404] }),
		},
		"/subscriptions/{id}": {
			put: endpoint("Subscriptions", "Cambiar el aviso", { body: "SubscriptionUpdate", codes: [400, 401, 403, 404] }),
			delete: endpoint("Subscriptions", "Cancelar la suscripción", { status: 204, codes: [400, 401, 403, 404] }),
		},
		"/views": {
			get: endpoint("Views", "Tus visualizaciones", { codes: [401] }),
			post: endpoint("Views", "Registrar una visualización", {
				body: "View",
				status: 201,
				codes: [400, 401, 403, 404],
			}),
		},
		"/views/{id}": {
			get: endpoint("Views", "Obtener una visualización", { codes: [400, 401, 403, 404] }),
			put: endpoint("Views", "Actualizar una visualización propia", {
				body: "ViewUpdate",
				codes: [400, 401, 403, 404],
			}),
			delete: endpoint("Views", "Borrar una visualización propia", { status: 204, codes: [400, 401, 403, 404] }),
		},
	}),
};
