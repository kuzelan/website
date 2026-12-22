import { ShaderMaterial, Vector3 } from 'three';

// The boards use local coordinates for machined edges and a studio reflection
// in view space so highlights travel across the surface as it turns.
export function finish(kind, side, height) {
  return new ShaderMaterial({
    defines: { [kind]: 1 },
    uniforms: {
      halfSize: {value: new Vector3(side, height, side).multiplyScalar(.5)},
      highlight: {value: 0},
    },
    vertexShader: `
      varying vec3 surface, face, viewNormal;
      void main() {
        surface = position;
        face = normal;
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 surface, face, viewNormal;
      uniform vec3 halfSize;
      uniform float highlight;
      float stripe(float t, float width) { return exp(-abs(t)/width); }
      float grain(vec2 st) {
        vec3 p = fract(vec3(st.xyx)*.1031);
        p += dot(p,p.yzx + 33.33);
        return fract((p.x + p.y) * p.z)-.5;
      }
      void main() {
        vec3 p = surface / halfSize;
        vec3 n = normalize(viewNormal);
        vec3 reflection = reflect(vec3(0.,0.,-1.), n);
        float edge = 1.-max(abs(p.x),abs(p.z));
        float rim = min(1.,pow(1.-max(0.,n.z), 3.));
        float across = (p.x + p.z)*.5;
        float depth = (p.z-p.x)*.5;
        float st = across + depth*.33 + reflection.x*.28;
        float top = smoothstep(.25,.94,face.y);
        float noise = grain(surface.xz*1037.);
        float window = stripe(st+.58,.24)+.6*stripe(st-.28,.15);
        float shine = stripe(reflection.x+.4,.12) + stripe(reflection.x-.74,.13);
        float bend = 1.-max(max(abs(face.x),abs(face.z)),abs(face.y));
        float polish = clamp(6.*bend+rim,0.,1.);
        vec3 lime = vec3(.84,1.,.27);
        vec3 col;
        #if defined(ACRYLIC) || defined(SMOKE)
          float corner = 1.-min(abs(p.x),abs(p.z));
          float glow = stripe(edge,.026);
          float wall = .075+.32*window + .38*stripe(corner-.04,.04)
                     + .45*stripe(abs(p.y)-.78,.13)+shine*.09;
          wall += .48*stripe(st+.66,.014)+.28*stripe(st-.33,.04);
          float bevel = polish*(.19+.64*shine + .3*window);
          float glint = stripe(abs(p.y)-.925,.021);
          float reflectionBand = stripe(st+.09,.017)+stripe(st-.61,.038)+stripe(st+.71,.012);
          wall += .47*reflectionBand+.26*glint;
          float rail= stripe(edge-.034,.008)*top;
          float margin = stripe(edge-.036,.004);
          // Light from the service connections reflected in the glass.
          float port = stripe(abs(across)-.46,.055)*stripe(depth,.43);
          #ifdef ACRYLIC
            float light = .54+.27*window +.34*depth +.26*across+.12*glow;
            light -= .16*stripe(st+.31,.24);
            col = mix(vec3(.76,.95,.012)*(.02+wall*1.35)+.22*port*lime,
                      vec3(.88,1.,.105)*light+.28*port*lime,top);
            col += vec3(.02,.056,.0)+vec3(.19,.23,.02)*glow*top;
            col += (1.-top)*vec3(.46,.51,.042)*stripe(abs(p.y)-.81,.09);
            col += vec3(.72,.88,.29)*bevel+rail*vec3(.67,.74,.4);
            col += vec3(.62,.61,.39)*stripe(st+.57,.047)*(.33+.67*glow)+vec3(.65,.71,.22)*stripe(corner-.025,.025);
          #else
            col = mix(vec3(.86,.92,1.)*wall*.73,vec3(.93,.98,1.)*
              (.061+.23*window+.09*depth+.26*glow),top);
            col += vec3(bevel+.58*rail)+lime*port*.31;
          #endif
          col += vec3(noise*.016);
        #else
          float brushed = grain(vec2(surface.x*45., surface.z*3000.));
          #ifdef SILICON
            float value = .14 + .16*window + noise*.048;
          #else
            float value = .045 + .19*window + brushed*.047 + noise*.022;
          #endif
          col = vec3(mix(.037 + .062*window + .045*shine, value, top));
          col += vec3(polish*(.13+.38*shine+.36*window));
          col += vec3(.32*stripe(edge-.042,.006)*top);
          col += vec3(.01*top);
        #endif
        col += highlight*lime*(.065 + .28*polish + .13*stripe(edge,.06));
        gl_FragColor=vec4(col,1.);
      }
    `,
  });
}
