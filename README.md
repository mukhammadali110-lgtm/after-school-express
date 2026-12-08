# After-school lessons shop: Express back end

This is the back end (REST API) for the after-school lessons shop. It is built with
**Node.js + Express** and stores its data in **MongoDB Atlas** using the official
native `mongodb` driver (no Mongoose). The Vue front end calls it with `fetch`.

The only dependencies are `express` and `mongodb`. The logger, CORS and image
middleware are written by hand in `server.js`.

## Files

| File | What it does |
|---|---|
| `server.js` | Creates the Express app, adds the middleware, plugs in the routes, connects to MongoDB and starts listening |
| `db.js` | Connects to MongoDB once and shares the database (`getDb`) with the routes |
| `routes/lessons.js` | `GET /lessons`, `GET /search`, `PUT /lessons/:id` |
| `routes/orders.js` | `POST /orders`, `GET /enrolment/:lessonid` |
| `routes/teachers.js` | `GET /teachers`, `GET /teachers/:id/lessons` |
| `seed.js` | Fills the `lesson` and `teacher` collections with the starting data |
| `export.js` | Writes the `lesson`, `order` and `teacher` collections to `../exports/*.json` |
| `public/images/` | Lesson pictures, served at `/images/<file>` |
| `render.yaml` | Settings for deploying on Render.com |

## Run it locally

Needs Node.js 20.19 or newer.

```bash
npm install
cp .env.example .env      # then put your Atlas connection string in .env
npm run seed              # adds the 12 lessons and 6 teachers
npm start                 # http://localhost:3000
```

- `npm run seed` keeps existing orders. Use `node seed.js --reset-orders` to delete them too.
  Seeding creates new lesson ids, so old orders will not match the new lessons.
- `npm run export` writes `../exports/lesson.json`, `order.json` and `teacher.json`
  (MongoDB Extended JSON, ready for `mongoimport --jsonArray`).

Environment variables (`.env` locally, the Render dashboard when deployed):

| Name | Needed | Meaning |
|---|---|---|
| `MONGODB_URI` | yes | Atlas connection string. Keep it secret, never commit it. |
| `DB_NAME` | no | Database name, default `afterschool` |
| `PORT` | no | Ignored on your computer: the server always uses port `3000`, which the front end expects. Only used on Render, which sets it for you |

## Routes

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/` | none | short JSON list of the routes |
| GET | `/lessons` | none | array of all lessons |
| GET | `/search?q=term` | `q` | lessons where topic, location, price or space contains `q` (any case). Empty `q` returns all lessons |
| POST | `/orders` | `{ firstName, lastName, email, phone, country, items: [{ lessonId, spaces }] }` | `201 { message, orderId }`, or `400 { error }` if the input is wrong |
| PUT | `/lessons/:id` | any lesson fields, e.g. `{ "space": 3 }` | `200` with the updated lesson. `400` bad id or empty body, `404` no such lesson |
| GET | `/teachers` | none | array of teachers |
| GET | `/teachers/:id/lessons` | none | `{ teacher, lessons: [...] }` |
| GET | `/enrolment/:lessonid` | none | `{ lessonId, topic, enrolment }`: total spaces bought for that lesson |
| GET | `/images/:file` | none | the image, or `404 { error: "Image not found: <file>" }` |

Anything else gets `404 { error: "Route not found: ..." }`.

Collections in the `afterschool` database: `lesson`, `order`, `teacher`.

## Middleware order (in `server.js`)

1. **Logger**: prints one line per request.
2. **CORS**: adds the `Access-Control-Allow-*` headers and answers `OPTIONS` with `204`.
3. **`express.json()`**: turns the JSON body into `req.body`.
4. **Images**: on `/images`, sends the file if it exists, else the 404 JSON.
5. **Routes**, then the **404 handler** and the **error handler**.

## How to explain the logger output

A line looks like this:

```
[2026-12-08T11:54:52.516Z] POST /orders -> 201 (19 ms)
  body: {"firstName":"John","lastName":"Smith","email":"john@example.com","phone":"971501234567","country":"AE","items":[{"lessonId":"6b17...","spaces":2}]}
```

- `[2026-12-08T11:54:52.516Z]`: when the response was sent (ISO time, UTC).
- `POST /orders`: the HTTP method and the full URL the client asked for.
- `-> 201`: the status code we replied with (200 OK, 201 Created, 204 No Content,
  400 bad input, 404 not found, 500 server error).
- `(19 ms)`: how long the server took to answer.
- `body:`: only for POST and PUT, the JSON the client sent us.

The logger runs first for every request. It records the start time, then waits for
the response's `finish` event, so it can print the real status code at the end.
When the front end places an order you see one `POST /orders -> 201` line followed
by one `PUT /lessons/<id> -> 200` line per lesson in the cart. Before each of
those the browser may send an `OPTIONS ... -> 204` line: that is the CORS preflight.
