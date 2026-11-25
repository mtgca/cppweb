# C++ local

Página web sencilla para escribir, compilar y ejecutar C++ en tu propia computadora.
No usa internet ni servidores externos: solo Python 3 y el compilador instalado (g++ o clang++).

## Uso

```bash
python3 server.py
```

Se abre el navegador en http://localhost:8000. Opciones: `--port 9000`, `--no-browser`.

## Requisitos

- Python 3 (sin paquetes adicionales)
- Un compilador de C++:
  - macOS: `xcode-select --install`
  - Linux: `sudo apt install g++`
  - Windows: MinGW-w64 / MSYS2 (que `g++` esté en el PATH)

## Funciones

- Editor con resaltado de sintaxis, números de línea, autoindentación y cierre de llaves
- Entrada estándar (stdin) para programas con `cin`
- Errores y advertencias del compilador (`-Wall -Wextra`) coloreados
- Límite de tiempo de 5 s (detecta bucles infinitos) y aviso de segfault
- Selector de estándar (C++11 a C++23) y ejemplos para el curso
- Abrir/descargar `.cpp`; el código se guarda automáticamente en el navegador
- Atajos: Ctrl/⌘+Enter ejecuta, Ctrl/⌘+S descarga

## Seguridad

El servidor solo escucha en `127.0.0.1` y rechaza peticiones de otras páginas web,
pero ejecuta el código sin sandbox: úsalo para tu propio código.
