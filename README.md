# TextFrame

[Открыть TextFrame](https://dilnok.github.io/textframe/)

TextFrame находит текстовые блоки на изображениях и рассчитывает их долю в процентах. Пересечения рамок учитываются один раз. Вся обработка происходит в браузере.

Добавьте файлы перетаскиванием или через Ctrl+V. Рамки можно менять вручную. Потяните за плашку с процентом, чтобы переместить картинку. Delete удаляет рамку, Ctrl+Z отменяет действие.

## Запуск

Откройте index.html в современном браузере. Сервер, интернет и установка пакетов не нужны. При переносе копируйте папку целиком.

Для GitHub Pages поместите содержимое этой папки в корень публикуемого каталога. Сборка не требуется. Пути относительные.

- css/style.css — оформление.
- js/app.js — холст, загрузка, управление и расчёт площади.
- js/detector.js — подготовка изображения, поиск строк и объединение в блоки.
- model/pp-ocrv3.js — [PP-OCRv3_mobile_det](https://huggingface.co/monkt/paddleocr-onnx/tree/main/detection/v3).
- runtime/ — ONNX Runtime Web 1.20.1, загрузчик и WebAssembly.
- NOTICES.txt — лицензии сторонних компонентов.

Модель, загрузчик и WebAssembly упакованы в gzip и Base64 внутри обычных JS-файлов для совместимости с file://. Обработка выполняется в браузере.

Лицензия ONNX Runtime — [runtime/LICENSE.txt](runtime/LICENSE.txt).


## Лицензия

Код TextFrame распространяется на условиях [GNU General Public License v3.0](LICENSE) (GPL-3.0-only). Лицензии сторонних компонентов приведены в [NOTICES.txt](NOTICES.txt) и [runtime/LICENSE.txt](runtime/LICENSE.txt).
