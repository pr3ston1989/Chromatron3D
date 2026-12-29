// Ask the graphics context that actually draws the board, not the OS list
// of installed adapters. The name stays in this window and is never saved.
export function readAdapter(gl){
 let raw='';
 try{
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  raw=String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)??'').trim();
 }catch{/* Renderer identification can be disabled. */}
 const cpu=/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft (?:basic render|warp)|lavapipe/i.test(raw);
 const generic=/^(?:|WebKit WebGL|WebGL|ANGLE|unknown renderer|Mozilla)$/i.test(raw);
 let name=raw.replace(/^ANGLE \([^,]+,\s*/i,'').replace(/,\s*(?:D3D\w*|OpenGL.*|Vulkan.*|Metal)\)$/i,'')
  .replace(/\s+Direct3D\w*\b.*/i,'').replace(/\s*\(0x[0-9a-f]+\)/ig,'').trim();
 if(/swiftshader/i.test(raw))name='SwiftShader';
 return {raw,name:generic?'':name,cpu};
}

export function adapterCaption(adapter,pl){
 if(!adapter?.name)return pl?'WebGL · brak nazwy układu':'WebGL · adapter name unavailable';
 return (adapter.cpu?'CPU':'GPU')+' · '+adapter.name;
}
