# LendLoop

Proyecto de aprendizaje para practicar **Next.js, Clerk, Convex y n8n** con una app de préstamos entre vecinos. La idea es que alguien pueda publicar un taladro, prestárselo a otra persona y recibirlo de vuelta.

El punto de partida es la [consigna de Fluence](docs/assignment.md). Ahí están los requisitos, el bonus y los criterios de evaluación. Por ahora el repositorio contiene solo documentación.

## Recorrido de práctica

Usá dos cuentas de prueba. Ana tiene un taladro y Bruno lo quiere pedir prestado. En cada etapa, probá qué ve cada uno y qué datos pasan de un sistema a otro.

| Etapa | Qué construir | Cómo comprobarlo |
| --- | --- | --- |
| 1. Next.js + Convex | Crear la página pública con App Router y consultar las herramientas disponibles en Convex. Cargar un taladro de prueba. | Abrir la página sin sesión e inspeccionar la respuesta de Convex. Del taladro solo deben viajar el nombre y la categoría. |
| 2. Clerk + Convex | Iniciar sesión y asociar cada publicación con la identidad autenticada. | Ana publica el taladro. Si Bruno intenta editarlo desde una llamada directa a Convex, la operación se rechaza. |
| 3. Primer flujo de n8n | Permitir que Bruno elija fechas y envíe una solicitud. Desde Convex, llamar a un webhook firmado de n8n que registre una notificación simulada para Ana. | Revisar la ejecución en n8n y los campos recibidos. Repetir la prueba con una firma inválida y comprobar que no se genere el aviso. |
| 4. Ciclo del préstamo | Agregar las vistas personales, el filtro por categoría, la aprobación, el rechazo y la devolución. Reutilizar el flujo para los cambios de estado. | Ana aprueba la solicitud. Bruno recibe el aviso y puede ver el nuevo estado. Al registrar la devolución, el taladro vuelve a estar disponible. |
| 5. Recordatorios de n8n | Programar una consulta diaria de préstamos vencidos y guardar en Convex el resultado de cada recordatorio. | Crear un préstamo vencido y otro vigente. Reintentar la misma ejecución y verificar que Bruno reciba un solo aviso por el vencido. Forzar un error y buscarlo en el historial. |
| 6. Administración | Implementar los permisos de administración en Convex. | Con una cuenta administradora, revisar todos los préstamos, destacar a Ana y retirar una publicación ajena. Repetir las operaciones con la cuenta de Bruno y comprobar que fallen. |

## Decisiones para documentar durante la práctica

- ¿Qué significa que una herramienta esté disponible si tiene una reserva para la semana que viene?
- ¿Quién puede marcar la devolución y qué comprueba Convex antes de aceptarla?
- ¿Cómo distingue n8n un reintento del recordatorio que corresponde enviar al día siguiente?

Al implementar cada etapa, agregá al README los pasos para reproducirla en local, las variables de entorno necesarias y las decisiones de arquitectura, seguridad y minimización de datos. Para cerrar el proyecto, incluí qué cambiarías para llevarlo a producción.
