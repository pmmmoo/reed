# reed

A reader for your own books that reads them aloud. It opens EPUB, PDF and plain text, and the voices run in the browser. A chapter or some pages can be saved as an MP3.

Made for Chrome on a computer. Open the web page and add a book. After the first visit and the voice download, it works without internet.

## Privacy

Books, notes, places and settings stay on your computer: in the browser and in a folder that you choose. Nothing is uploaded. The voices are downloaded once from Hugging Face.

## Licence

reed is published under the GNU General Public License, version 3 or later (see `LICENSE`), without any warranty. It contains or downloads these parts:

| Part | Licence |
|---|---|
| [eSpeak NG](https://github.com/espeak-ng/espeak-ng), with its German and French dictionaries, through [phonemizer.js](https://github.com/xenova/phonemizer.js) | GPL 3 or later |
| [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) voices and [model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) | Apache 2.0 |
| [Phonon 31M](https://huggingface.co/gradium/phonon-31m-en), its [voices](https://huggingface.co/gradium/phonon-voices) and [phonon-tts](https://www.npmjs.com/package/phonon-tts) 0.10.1 | Apache 2.0 (phonon-tts: MIT or Apache 2.0) |
| [PDF.js](https://github.com/mozilla/pdf.js) | Apache 2.0 |
| [LAME](https://lame.sourceforge.io), through [lamejs](https://www.npmjs.com/package/@breezystack/lamejs) 1.2.7 | LGPL 3 |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) | MIT |

The Apache licence text is at <https://www.apache.org/licenses/LICENSE-2.0>.

## Source

`index.html` is built from `source/`: `base.html` is an earlier version of the app, `patch5.py` to `patch14.py` change it and add the `.js` and `.css` files next to them, and `mksite.sh` runs everything and writes `index.html` and `sw.js`. The scripts expect the files in `~/b`.
The German and French dictionaries come from the Python package `espeakng_loader`, and `pw.js` needs the npm package `phonon-tts` 0.10.1.
