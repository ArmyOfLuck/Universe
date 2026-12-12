(function () {
  'use strict';

  function baseVocabPath() {
    return window.location.pathname.includes('/src/pages/') ? '../../db' : './db';
  }

  var VOCAB_SOURCES = [
    { label: 'A', path: baseVocabPath() + '/vocab_A.json', enabled: true },
    { label: 'B', path: baseVocabPath() + '/vocab_B.json', enabled: true },
    { label: 'C', path: baseVocabPath() + '/vocab_C.json', enabled: true },
    { label: 'D', path: baseVocabPath() + '/vocab_D.json', enabled: true },
    { label: 'E', path: baseVocabPath() + '/vocab_E.json', enabled: true },
    { label: 'F', path: baseVocabPath() + '/vocab_F.json', enabled: true },
    { label: 'G', path: baseVocabPath() + '/vocab_G.json', enabled: true },
    { label: 'H', path: baseVocabPath() + '/vocab_H.json', enabled: true },
    { label: 'I', path: baseVocabPath() + '/vocab_I.json', enabled: true },
    { label: 'J', path: baseVocabPath() + '/vocab_J.json', enabled: true },
    { label: 'K', path: baseVocabPath() + '/vocab_K.json', enabled: true },
    { label: 'L', path: baseVocabPath() + '/vocab_L.json', enabled: true },
    { label: 'M', path: baseVocabPath() + '/vocab_M.json', enabled: true },
    { label: 'N', path: baseVocabPath() + '/vocab_N.json', enabled: true },
    { label: 'O', path: baseVocabPath() + '/vocab_O.json', enabled: true },
    { label: 'P', path: baseVocabPath() + '/vocab_P.json', enabled: true },
    { label: 'Q', path: baseVocabPath() + '/vocab_Q.json', enabled: true },
    { label: 'R', path: baseVocabPath() + '/vocab_R.json', enabled: true },
    { label: 'S', path: baseVocabPath() + '/vocab_S.json', enabled: true },
    { label: 'T', path: baseVocabPath() + '/vocab_T.json', enabled: true },
    { label: 'U', path: baseVocabPath() + '/vocab_U.json', enabled: true },
    { label: 'V', path: baseVocabPath() + '/vocab_V.json', enabled: true },
    { label: 'W', path: baseVocabPath() + '/vocab_W.json', enabled: true },
    { label: 'X', path: baseVocabPath() + '/vocab_X.json', enabled: true },
    { label: 'Y', path: baseVocabPath() + '/vocab_Y.json', enabled: true },
    { label: 'Z', path: baseVocabPath() + '/vocab_Z.json', enabled: true },
    { label: 'Pack 1', path: baseVocabPath() + '/vocab1.json', enabled: true },
    { label: 'Pack 2', path: baseVocabPath() + '/vocab2.json', enabled: true },
    { label: 'New', path: baseVocabPath() + '/vocab_new.json', enabled: true },
  ];

  var ImportVocab = {};

  ImportVocab.loadAll = async function () {
    if (!window.DB || !DB._ready) {
      await DB.init();
    }
    var sources = VOCAB_SOURCES.filter(function (s) { return s.enabled !== false; });
    var total = 0;
    for (var i = 0; i < sources.length; i++) {
      try {
        var resp = await fetch(sources[i].path);
        var data = await resp.json();
        var count = DB.importVocabJson(data);
        total += count;
        console.log('[' + sources[i].label + '] Imported ' + count + ' words');
      } catch (e) {
        console.warn('[' + sources[i].label + '] Failed:', e);
      }
    }
    console.log('Total vocab imported: ' + total);
    return total;
  };

  ImportVocab.clearAll = function () {
    DB.exec('DELETE FROM vocab_words');
    console.log('Cleared all vocab words');
  };

  window.ImportVocab = ImportVocab;
})();
