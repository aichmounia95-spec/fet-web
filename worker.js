importScripts('fetcl.js');

function collect(FS, dir, out) {
  for (const name of FS.readdir(dir)) {
    if (name === '.' || name === '..') continue;
    const path = dir + '/' + name;
    if (FS.isDir(FS.stat(path).mode)) collect(FS, path, out);
    else out.push({ name, text: FS.readFile(path, { encoding: 'utf8' }) });
  }
  return out;
}

onmessage = async ({ data }) => {
  const log = line => postMessage({ type: 'log', line });
  try {
    const name = ['createFet', 'fetcl_entry'].find(n => typeof self[n] === 'function')
      || Object.getOwnPropertyNames(self).find(n => n.endsWith('_entry'));
    if (!name) throw new Error('لم يُعثر على دالة تشغيل المحرك');
    const fet = await self[name]({ print: log, printErr: log });
    fet.FS.mkdir('/work');
    fet.FS.mkdir('/work/out');
    fet.FS.writeFile('/work/data.fet', data.input);
    try {
      fet.callMain(['--inputfile=/work/data.fet', '--outputdir=/work/out',
                    '--timelimitseconds=' + data.seconds]);
    } catch (e) {
      if (e.name !== 'ExitStatus') throw e;
    }
    postMessage({ type: 'done', files: collect(fet.FS, '/work/out', []) });
  } catch (e) {
    postMessage({ type: 'error', message: String(e.message || e) });
  }
};
