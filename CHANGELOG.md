# Changelog

## [1.0.0] - 2026-12-26

### Architecture
- Reorganización del frontend en módulos con separación de dominio, aplicación, infraestructura y presentación.
- Desacoplamiento de autenticación y organización de páginas y componentes.
- Separación de las responsabilidades de coros, integrantes, conciertos y repertorio.
- Refactorización de formaciones, transiciones y preferencias.

### Authentication
- Mejoras en la restauración de sesiones y la navegación protegida.
- Tratamiento de errores de sesión obsoletos y reintentos de navegación.

### Formations
- Extracción de casos de uso para guardar posiciones y aplicar reglas de formaciones.

### Testing
- Ampliación de pruebas para los reintentos de restauración de navegación protegida.

## [0.3.0] - 2026-12-02

- [CHOIR-151] Incorporar - gestión de integrantes: alta, edición, baja lógica y reactivación.
- [CHOIR-116] Incorporar - preferencias artísticas para la optimización del repertorio y explicación del ranking de propuestas.
- Mejorar - renderizado y navegación de rutas privadas en el navegador.

## [0.2.0] - 2026-11-18

- [CHOIR-128] Incorporar - auditoría de accesibilidad de pantallas.
- [CHOIR-134] Mejorar - navegación mediante enlace para saltar al contenido.
- [CHOIR-135] Incorporar - alternativa de teclado para mover integrantes en formaciones.
- [CHOIR-136] Mejorar - anuncios accesibles al crear y actualizar coros.
- [CHOIR-125] Incorporar - fundamentos y patrones compartidos del sistema de diseño.
