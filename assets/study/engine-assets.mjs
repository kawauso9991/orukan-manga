// Network allowlist. @browsermt/bergamot-translator 0.4.9 + the Mozilla en-ja
// base-memory release (same decoded bytes as Remote Settings en-ja v2.3).
// Hash both the transported files and, for gzip, the decompressed bytes.
export const assets = [
  {
    "key": "wasm",
    "size": 5174294,
    "hash": "95a2b58dd6773bf1b3f345d71f9149928b9f75f4ec9c9064c0b3e42c298671b2",
    "url": "https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/worker/bergamot-translator-worker.wasm"
  },
  {
    "key": "srcvocab",
    "url": "https://storage.googleapis.com/download/storage/v1/b/moz-fx-translations-data--303e-prod-translations-data/o/models%2Fen-ja%2Fllmaat_finetune10M_qe8_f2_ApiGGQIwTKuF9i_k3n9Q2Q%2Fexported%2Fsrcvocab.enja.spm.gz?alt=media",
    "size": 404352,
    "hash": "12d8ffc83fc0bb61494d95701f6a298bbad5c999a043d4a48a1c1bd61e092167",
    "gzip": {
      "size": 796275,
      "hash": "970c98d174fc01e0339fbabbf45af36a4be3f26f819ec1a5ea1189f71e091889"
    }
  },
  {
    "key": "model",
    "url": "https://storage.googleapis.com/download/storage/v1/b/moz-fx-translations-data--303e-prod-translations-data/o/models%2Fen-ja%2Fllmaat_finetune10M_qe8_f2_ApiGGQIwTKuF9i_k3n9Q2Q%2Fexported%2Fmodel.enja.intgemm.alphas.bin.gz?alt=media",
    "size": 33052218,
    "hash": "99fc8fc120189930beadacb2eef4b049d0794ac6132d1266340e457c95730368",
    "gzip": {
      "size": 43849787,
      "hash": "59ae659f9bb63e4f81f474fe3c03d3f4499434b5f9e779fab7c12a45f31fd562"
    }
  },
  {
    "key": "trgvocab",
    "url": "https://storage.googleapis.com/download/storage/v1/b/moz-fx-translations-data--303e-prod-translations-data/o/models%2Fen-ja%2Fllmaat_finetune10M_qe8_f2_ApiGGQIwTKuF9i_k3n9Q2Q%2Fexported%2Ftrgvocab.enja.spm.gz?alt=media",
    "size": 431278,
    "hash": "be7fec234b5fc94616276ee6cca69f3a8cbfa6762fdf278dfc6b11eaf669cc48",
    "gzip": {
      "size": 827144,
      "hash": "3b3d9f8f3a034d98d0a476f1794fa79c01e4e98a967ceb6777a66ba2d03ec1e1"
    }
  },
  {
    "key": "lex",
    "url": "https://storage.googleapis.com/download/storage/v1/b/moz-fx-translations-data--303e-prod-translations-data/o/models%2Fen-ja%2Fllmaat_finetune10M_qe8_f2_ApiGGQIwTKuF9i_k3n9Q2Q%2Fexported%2Flex.50.50.enja.s2t.bin.gz?alt=media",
    "size": 2341409,
    "hash": "7966382f7a9ba15993c67721526921d8901caa0f8add56eff04e4bb327d57c11",
    "gzip": {
      "size": 4128360,
      "hash": "edfb7eb47b98a2689b804ab3614c31b24f1257aa54b1154da3d85e1ae8152d9f"
    }
  }
];
export const transferSize = assets.reduce((n,a)=>n+a.size,0);
export const cacheName = "orukan-manga.study.translation.en-ja-2.3-b0.4.9.gz";
