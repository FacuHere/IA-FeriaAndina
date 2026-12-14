import ts from 'typescript';
import { readFileSync, readdirSync } from 'node:fs';
let errores = 0;
for (const ruta of readdirSync('src',{recursive:true})) {
  if (!/\.tsx?$/.test(ruta)) continue;
  const archivo = ts.createSourceFile(ruta,readFileSync('src/'+ruta,'utf8'),ts.ScriptTarget.Latest,true);
  function revisar(nodo) {
    if (nodo.kind === ts.SyntaxKind.AnyKeyword || nodo.kind === ts.SyntaxKind.DebuggerStatement) {
      console.error(ruta, archivo.getLineAndCharacterOfPosition(nodo.getStart()).line+1, 'any explícito o debugger');
      errores++;
    }
    ts.forEachChild(nodo,revisar);
  }
  revisar(archivo);
}
process.exitCode = errores ? 1 : 0;
