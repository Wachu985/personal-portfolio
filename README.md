# Portfolio de Pedro Domínguez

Web personal hecha con [Astro](https://astro.build) y TypeScript. Se publica como archivos estáticos.

## Empezar

Necesitas Node 24 y pnpm 11.

```bash
pnpm install
pnpm dev
```

La web queda en `http://localhost:4321`.

## Comandos

| Comando      | Qué hace                                                        |
| ------------ | --------------------------------------------------------------- |
| `pnpm dev`   | Arranca la web y la actualiza al guardar                        |
| `pnpm check` | Pasa todo: formato, reglas de capas, tipos, pruebas y web final |
| `pnpm test`  | Solo las pruebas                                                |
| `pnpm build` | Genera la web en `dist/`                                        |

## Capas

```text
src/
├─ domain/          Proyecto, trabajo y perfil, con sus reglas. No importa nada.
├─ application/     Casos de uso y puertos (las interfaces que necesitan).
├─ infrastructure/  Lee content/ con Astro y lo convierte al dominio.
├─ composition/     Une cada puerto con su implementación.
├─ presentation/    Portada (home), página de proyecto, contacto, movimiento y piezas comunes.
└─ pages/           Rutas.
```

Las dependencias van siempre hacia `domain`. Lo que puede importar cada capa está en
[`eslint/layers.js`](eslint/layers.js); si una importa lo que no debe, `pnpm lint` falla.

Para importar de otra capa se usa `@/capa/archivo`. Dentro de la misma carpeta, `./archivo`.

## Añadir un proyecto

La web está en inglés: escribe en inglés todo lo que se lee. No hay que tocar el código. Cada carpeta de `content/projects/` es un proyecto, con su sitio en la
portada y su propia página.

1. Crea `content/projects/mi-proyecto/`. El nombre de la carpeta será su dirección:
   `/projects/mi-proyecto/`. Usa minúsculas, números y guiones.
2. Pon dentro la captura principal, por ejemplo `cover.webp`. También valen PNG y JPG.
3. Crea ahí mismo `project.yaml`:

```yaml
order: 25 # su sitio en la lista; van de 10 en 10 para poder colar uno en medio
name: My project
tagline: What it does, in one sentence.
summary: One or two more sentences.
technologies: [TypeScript, PostgreSQL]
cover:
  file: ./cover.webp
  alt: What the screenshot shows
sections:
  - title: What it solves
    body: The problem and who has it.
  - title: How it’s built
    body: The decisions I made.

# Lo que sigue es opcional
gallery:
  - file: ./settings.webp
    alt: What the screenshot shows
    caption: The caption below it
code:
  language: typescript
  source: |-
    const hello = 'world';
links:
  - label: Code on GitHub
    url: https://github.com/usuario/mi-proyecto
```

Para quitar un proyecto, borra su carpeta. Para cambiar el orden, cambia `order`.

## El resto del contenido

- **Trabajos:** un archivo por trabajo en `content/jobs/`. Se ordenan solos, del más reciente al más
  antiguo.
- **Tu presentación, tecnologías, formación, correo y redes:** en `content/profile.yaml`.
- **Tu currículum:** el PDF está en `public/curriculum/`. Para cambiarlo, pon el nuevo con el mismo
  nombre. Si cambia el nombre, cámbialo también en `resume`, en `content/profile.yaml`.
- **Tu WhatsApp:** `whatsapp`, dentro de `contact`, en `content/profile.yaml`. Lleva el prefijo del país.
- **Imágenes provisionales:** se llaman `placeholder.webp` y llevan `provisional: true` en `cover`. Al
  poner la captura real, cambia `file` y borra esa línea.
- **Si cambias una imagen, cámbiale también el nombre.** En `localhost`, el navegador guarda la antigua y
  la sigue enseñando si se llama igual. En la web publicada no pasa.

Si falta un dato o una imagen, o un enlace está mal escrito, la web no se genera y el error dice qué
archivo es. Una prueba comprueba además que el código no nombra ningún proyecto ni trabajo concreto.

## El movimiento

La web se genera quieta y completa. El movimiento se pone encima con dos clases en `<html>`:

- `moving`: las partículas se mueven y aparece el botón de pausa.
- `journey`: el recorrido del portátil, solo en la portada.

No se ponen si el sistema pide menos movimiento o ahorro de datos. Si el contenido no cabe en la
ventana, el recorrido tampoco se activa.

| Carpeta de `src/presentation/` | Qué tiene                                                   |
| ------------------------------ | ----------------------------------------------------------- |
| `motion/`                      | Cámara, fotogramas, partículas y cálculos. No importa nada. |
| `journey/`                     | Una escena por sección de la portada                        |
| `viewer/`                      | La ficha que se abre desde la lista y el vuelo de la imagen |
| `backdrop/`                    | El fondo de partículas y su pausa                           |

Los fotogramas del portátil están en `public/scene/`. No dependen del contenido: el alto del recorrido
sale del número de proyectos y de trabajos.

### Un gesto, una sección

Un gesto de scroll cambia de sección con la animación entera, salvo en los proyectos y en su ficha. Cada
escena dice dónde se para en `rests()`. Lo hace `SectionScroll`; sin la línea que lo crea en
[`start-journey.ts`](src/presentation/journey/start-journey.ts) vuelve el scroll normal.

## Publicar

La web está en `https://wachu985.github.io`. Cada `git push` a `main` pasa todas las comprobaciones y, si
salen bien, la publica. Lo hace `.github/workflows/deploy.yml`. Si algo falla, sigue la versión anterior.

El repositorio se tiene que llamar `Wachu985.github.io`: con otro nombre, la web quedaría en una carpeta y
sus direcciones no funcionarían. Si cambias de dominio, cambia también `site`, en `astro.config.ts`.

## A dónde llegan los mensajes

El formulario abre el programa de correo de quien escribe, con el mensaje ya redactado. Para usar un
servicio, crea en `src/infrastructure/mail/` otra implementación del puerto `Mailbox` y cámbiala en
[`src/composition/contact.ts`](src/composition/contact.ts). El formulario no se entera.

## Licencias

La letra es [Geist](https://github.com/vercel/geist-font), con licencia
[SIL OFL 1.1](src/presentation/fonts/LICENSE).
