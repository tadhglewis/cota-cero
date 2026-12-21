// The browser host presses real keys to enter practice and start the clock.
// The delayed controller then sends DOM KeyboardEvents through the same input path.
// node tools/keyboard.mjs 0 --dist
// node tools/keyboard.mjs all --rate 4 --no-shots
// node tools/keyboard.mjs 0 --smoke --size 1440x810
import {main} from './devices.mjs'

await main(['keyboard', ...process.argv.slice(2)])
