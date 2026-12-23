import{a as e,c as t,f as n,i as r,n as i,o as a,r as o,s}from"./voice-wl1Ps8AS.js";/* empty css                */import{_ as c,a as l,c as u,f as d,g as f,h as p,i as ee,l as te,m,n as h,o as g,p as ne,s as re,t as ie,u as _,w as ae,x as oe}from"./sim-B8QEouDM.js";import{Dt as v,Et as se,F as y,Gt as ce,H as le,N as ue,Q as b,Tt as de,U as x,Ut as fe,Vt as pe,Wt as S,Yt as me,_ as C,an as w,c as he,d as T,gt as E,ht as D,in as O,j as k,ln as A,mt as ge,n as _e,on as j,q as ve,r as ye,t as be,tn as xe,u as M,w as N,x as Se,y as Ce}from"./constants-DnnsiDw4.js";import{t as we}from"./OrbitControls-D2YYxo5D.js";var P=n(t()),Te=n(s()),Ee=new w,De=new w,Oe=new w,ke=new O;function Ae(e,t,n){let r=Ee.setFromMatrixPosition(e.matrixWorld);r.project(t);let i=n.width/2,a=n.height/2;return[r.x*i+i,-(r.y*a)+a]}function je(e,t){let n=Ee.setFromMatrixPosition(e.matrixWorld),r=De.setFromMatrixPosition(t.matrixWorld),i=n.sub(r),a=t.getWorldDirection(Oe);return i.angleTo(a)>Math.PI/2}function Me(e,t,n,r){let i=Ee.setFromMatrixPosition(e.matrixWorld),a=i.clone();a.project(t),ke.set(a.x,a.y),n.setFromCamera(ke,t);let o=n.intersectObjects(r,!0);if(o.length){let e=o[0].distance;return i.distanceTo(n.ray.origin)<e}return!0}function Ne(e,t){if(t instanceof se)return t.zoom;if(t instanceof v){let n=Ee.setFromMatrixPosition(e.matrixWorld),r=De.setFromMatrixPosition(t.matrixWorld),i=t.fov*Math.PI/180,a=n.distanceTo(r);return 1/(2*Math.tan(i/2)*a)}return 1}function Pe(e,t,n){if(t instanceof v||t instanceof se){let r=Ee.setFromMatrixPosition(e.matrixWorld),i=De.setFromMatrixPosition(t.matrixWorld),a=r.distanceTo(i),o=(n[1]-n[0])/(t.far-t.near),s=n[1]-o*t.far;return Math.round(o*a+s)}}var Fe=e=>Math.abs(e)<1e-10?0:e;function Ie(e,t,n=``){let r=`matrix3d(`;for(let n=0;n!==16;n++)r+=Fe(t[n]*e.elements[n])+(n===15?`)`:`,`);return n+r}var Le=(e=>t=>Ie(t,e))([1,-1,1,1,1,-1,1,1,1,-1,1,1,1,-1,1,1]),Re=(e=>(t,n)=>Ie(t,e(n),`translate(-50%,-50%)`))(e=>[1/e,1/e,1/e,1,-1/e,-1/e,-1/e,-1,1/e,1/e,1/e,1,1,1,1,1]);function ze(e){return e&&typeof e==`object`&&`current`in e}var Be=P.forwardRef(({children:e,eps:t=.001,style:n,className:r,prepend:i,center:a,fullscreen:o,portal:s,distanceFactor:c,sprite:l=!1,transform:u=!1,occlude:d,onOcclude:f,castShadow:p,receiveShadow:ee,material:te,geometry:m,zIndexRange:h=[16777271,0],calculatePosition:g=Ae,as:ne=`div`,wrapperClass:re,pointerEvents:ie=`auto`,..._},ae)=>{let{gl:oe,camera:v,scene:se,size:y,raycaster:ce,events:le,viewport:ue}=M(),[b]=P.useState(()=>document.createElement(ne)),de=P.useRef(null),x=P.useRef(null),fe=P.useRef(0),pe=P.useRef([0,0]),S=P.useRef(null),me=P.useRef(null),C=s?.current||le.connected||oe.domElement.parentNode,T=P.useRef(null),E=P.useRef(!1),D=P.useMemo(()=>d&&d!==`blending`||Array.isArray(d)&&d.length&&ze(d[0]),[d]);P.useLayoutEffect(()=>{let e=oe.domElement;d&&d===`blending`?(e.style.zIndex=`${Math.floor(h[0]/2)}`,e.style.position=`absolute`,e.style.pointerEvents=`none`):(e.style.zIndex=null,e.style.position=null,e.style.pointerEvents=null)},[d]),P.useLayoutEffect(()=>{if(x.current){let e=de.current=Te.createRoot(b);if(se.updateMatrixWorld(),u)b.style.cssText=`position:absolute;top:0;left:0;pointer-events:none;overflow:hidden;`;else{let e=g(x.current,v,y);b.style.cssText=`position:absolute;top:0;left:0;transform:translate3d(${e[0]}px,${e[1]}px,0);transform-origin:0 0;`}return C&&(i?C.prepend(b):C.appendChild(b)),()=>{C&&C.removeChild(b),e.unmount()}}},[C,u]),P.useLayoutEffect(()=>{re&&(b.className=re)},[re]);let O=P.useMemo(()=>u?{position:`absolute`,top:0,left:0,width:y.width,height:y.height,transformStyle:`preserve-3d`,pointerEvents:`none`}:{position:`absolute`,transform:a?`translate3d(-50%,-50%,0)`:`none`,...o&&{top:-y.height/2,left:-y.width/2,width:y.width,height:y.height},...n},[n,a,o,y,u]),k=P.useMemo(()=>({position:`absolute`,pointerEvents:ie}),[ie]);P.useLayoutEffect(()=>{if(E.current=!1,u){var t;(t=de.current)==null||t.render(P.createElement(`div`,{ref:S,style:O},P.createElement(`div`,{ref:me,style:k},P.createElement(`div`,{ref:ae,className:r,style:n,children:e}))))}else{var i;(i=de.current)==null||i.render(P.createElement(`div`,{ref:ae,style:O,className:r,children:e}))}});let A=P.useRef(!0);he(e=>{if(x.current){v.updateMatrixWorld(),x.current.updateWorldMatrix(!0,!1);let e=u?pe.current:g(x.current,v,y);if(u||Math.abs(fe.current-v.zoom)>t||Math.abs(pe.current[0]-e[0])>t||Math.abs(pe.current[1]-e[1])>t){let t=je(x.current,v),n=!1;D&&(Array.isArray(d)?n=d.map(e=>e.current):d!==`blending`&&(n=[se]));let r=A.current;if(n){let e=Me(x.current,v,ce,n);A.current=e&&!t}else A.current=!t;r!==A.current&&(f?f(!A.current):b.style.display=A.current?`block`:`none`);let i=Math.floor(h[0]/2),a=d?D?[h[0],i]:[i-1,0]:h;if(b.style.zIndex=`${Pe(x.current,v,a)}`,u){let[e,t]=[y.width/2,y.height/2],n=v.projectionMatrix.elements[5]*t,{isOrthographicCamera:r,top:i,left:a,bottom:o,right:s}=v,u=Le(v.matrixWorldInverse),d=r?`scale(${n})translate(${Fe(-(s+a)/2)}px,${Fe((i+o)/2)}px)`:`translateZ(${n}px)`,f=x.current.matrixWorld;l&&(f=v.matrixWorldInverse.clone().transpose().copyPosition(f).scale(x.current.scale),f.elements[3]=f.elements[7]=f.elements[11]=0,f.elements[15]=1),b.style.width=y.width+`px`,b.style.height=y.height+`px`,b.style.perspective=r?``:`${n}px`,S.current&&me.current&&(S.current.style.transform=`${d}${u}translate(${e}px,${t}px)`,me.current.style.transform=Re(f,1/((c||10)/400)))}else{let t=c===void 0?1:Ne(x.current,v)*c;b.style.transform=`translate3d(${e[0]}px,${e[1]}px,0) scale(${t})`}pe.current=e,fe.current=v.zoom}}if(!D&&T.current&&!E.current){if(u){if(S.current){let e=S.current.children[0];if(e!=null&&e.clientWidth&&e!=null&&e.clientHeight){let{isOrthographicCamera:t}=v;if(t||m)_.scale&&(Array.isArray(_.scale)?_.scale instanceof w?T.current.scale.copy(_.scale.clone().divideScalar(1)):T.current.scale.set(1/_.scale[0],1/_.scale[1],1/_.scale[2]):T.current.scale.setScalar(1/_.scale));else{let t=(c||10)/400,n=e.clientWidth*t,r=e.clientHeight*t;T.current.scale.set(n,r,1)}E.current=!0}}}else{let t=b.children[0];if(t!=null&&t.clientWidth&&t!=null&&t.clientHeight){let e=1/ue.factor,n=t.clientWidth*e,r=t.clientHeight*e;T.current.scale.set(n,r,1),E.current=!0}T.current.lookAt(e.camera.position)}}});let ge=P.useMemo(()=>({vertexShader:u?void 0:`
          /*
            This shader is from the THREE's SpriteMaterial.
            We need to turn the backing plane into a Sprite
            (make it always face the camera) if "transfrom"
            is false.
          */
          #include <common>

          void main() {
            vec2 center = vec2(0., 1.);
            float rotation = 0.0;

            // This is somewhat arbitrary, but it seems to work well
            // Need to figure out how to derive this dynamically if it even matters
            float size = 0.03;

            vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
            vec2 scale;
            scale.x = length( vec3( modelMatrix[ 0 ].x, modelMatrix[ 0 ].y, modelMatrix[ 0 ].z ) );
            scale.y = length( vec3( modelMatrix[ 1 ].x, modelMatrix[ 1 ].y, modelMatrix[ 1 ].z ) );

            bool isPerspective = isPerspectiveMatrix( projectionMatrix );
            if ( isPerspective ) scale *= - mvPosition.z;

            vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale * size;
            vec2 rotatedPosition;
            rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
            rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
            mvPosition.xy += rotatedPosition;

            gl_Position = projectionMatrix * mvPosition;
          }
      `,fragmentShader:`
        void main() {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
        }
      `}),[u]);return P.createElement(`group`,_e({},_,{ref:x}),d&&!D&&P.createElement(`mesh`,{castShadow:p,receiveShadow:ee,ref:T},m||P.createElement(`planeGeometry`,null),te||P.createElement(`shaderMaterial`,{side:2,vertexShader:ge.vertexShader,fragmentShader:ge.fragmentShader})))}),Ve=be>=125?`uv1`:`uv2`,He=new C,F=new w,Ue=class extends le{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type=`LineSegmentsGeometry`,this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute(`position`,new y([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute(`uv`,new y([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(e){let t=this.attributes.instanceStart,n=this.attributes.instanceEnd;return t!==void 0&&(t.applyMatrix4(e),n.applyMatrix4(e),t.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let n=new x(t,6,1);return this.setAttribute(`instanceStart`,new ve(n,3,0)),this.setAttribute(`instanceEnd`,new ve(n,3,3)),this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e,t=3){let n;e instanceof Float32Array?n=e:Array.isArray(e)&&(n=new Float32Array(e));let r=new x(n,t*2,1);return this.setAttribute(`instanceColorStart`,new ve(r,t,0)),this.setAttribute(`instanceColorEnd`,new ve(r,t,t)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new A(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new C);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;e!==void 0&&t!==void 0&&(this.boundingBox.setFromBufferAttribute(e),He.setFromBufferAttribute(t),this.boundingBox.union(He))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new me),this.boundingBox===null&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(e!==void 0&&t!==void 0){let n=this.boundingSphere.center;this.boundingBox.getCenter(n);let r=0;for(let i=0,a=e.count;i<a;i++)F.fromBufferAttribute(e,i),r=Math.max(r,n.distanceToSquared(F)),F.fromBufferAttribute(t,i),r=Math.max(r,n.distanceToSquared(F));this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&console.error(`THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.`,this)}}toJSON(){}applyMatrix(e){return console.warn(`THREE.LineSegmentsGeometry: applyMatrix() has been renamed to applyMatrix4().`),this.applyMatrix4(e)}},We=class extends Ue{constructor(){super(),this.isLineGeometry=!0,this.type=`LineGeometry`}setPositions(e){let t=e.length-3,n=new Float32Array(2*t);for(let r=0;r<t;r+=3)n[2*r]=e[r],n[2*r+1]=e[r+1],n[2*r+2]=e[r+2],n[2*r+3]=e[r+3],n[2*r+4]=e[r+4],n[2*r+5]=e[r+5];return super.setPositions(n),this}setColors(e,t=3){let n=e.length-t,r=new Float32Array(2*n);if(t===3)for(let i=0;i<n;i+=t)r[2*i]=e[i],r[2*i+1]=e[i+1],r[2*i+2]=e[i+2],r[2*i+3]=e[i+3],r[2*i+4]=e[i+4],r[2*i+5]=e[i+5];else for(let i=0;i<n;i+=t)r[2*i]=e[i],r[2*i+1]=e[i+1],r[2*i+2]=e[i+2],r[2*i+3]=e[i+3],r[2*i+4]=e[i+4],r[2*i+5]=e[i+5],r[2*i+6]=e[i+6],r[2*i+7]=e[i+7];return super.setColors(r,t),this}fromLine(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}},Ge=class extends fe{constructor(e){super({type:`LineMaterial`,uniforms:xe.clone(xe.merge([T.common,T.fog,{worldUnits:{value:1},linewidth:{value:1},resolution:{value:new O(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}}])),vertexShader:`
				#include <common>
				#include <fog_pars_vertex>
				#include <logdepthbuf_pars_vertex>
				#include <clipping_planes_pars_vertex>

				uniform float linewidth;
				uniform vec2 resolution;

				attribute vec3 instanceStart;
				attribute vec3 instanceEnd;

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
						attribute vec4 instanceColorStart;
						attribute vec4 instanceColorEnd;
					#else
						varying vec3 vLineColor;
						attribute vec3 instanceColorStart;
						attribute vec3 instanceColorEnd;
					#endif
				#endif

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#ifdef USE_DASH

					uniform float dashScale;
					attribute float instanceDistanceStart;
					attribute float instanceDistanceEnd;
					varying float vLineDistance;

				#endif

				void trimSegment( const in vec4 start, inout vec4 end ) {

					// trim end segment so it terminates between the camera plane and the near plane

					// conservative estimate of the near plane
					float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
					float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
					float nearEstimate = - 0.5 * b / a;

					float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

					end.xyz = mix( start.xyz, end.xyz, alpha );

				}

				void main() {

					#ifdef USE_COLOR

						vLineColor = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

					#endif

					#ifdef USE_DASH

						vLineDistance = ( position.y < 0.5 ) ? dashScale * instanceDistanceStart : dashScale * instanceDistanceEnd;
						vUv = uv;

					#endif

					float aspect = resolution.x / resolution.y;

					// camera space
					vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
					vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

					#ifdef WORLD_UNITS

						worldStart = start.xyz;
						worldEnd = end.xyz;

					#else

						vUv = uv;

					#endif

					// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
					// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
					// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
					// perhaps there is a more elegant solution -- WestLangley

					bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

					if ( perspective ) {

						if ( start.z < 0.0 && end.z >= 0.0 ) {

							trimSegment( start, end );

						} else if ( end.z < 0.0 && start.z >= 0.0 ) {

							trimSegment( end, start );

						}

					}

					// clip space
					vec4 clipStart = projectionMatrix * start;
					vec4 clipEnd = projectionMatrix * end;

					// ndc space
					vec3 ndcStart = clipStart.xyz / clipStart.w;
					vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

					// direction
					vec2 dir = ndcEnd.xy - ndcStart.xy;

					// account for clip-space aspect ratio
					dir.x *= aspect;
					dir = normalize( dir );

					#ifdef WORLD_UNITS

						// get the offset direction as perpendicular to the view vector
						vec3 worldDir = normalize( end.xyz - start.xyz );
						vec3 offset;
						if ( position.y < 0.5 ) {

							offset = normalize( cross( start.xyz, worldDir ) );

						} else {

							offset = normalize( cross( end.xyz, worldDir ) );

						}

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						float forwardOffset = dot( worldDir, vec3( 0.0, 0.0, 1.0 ) );

						// don't extend the line if we're rendering dashes because we
						// won't be rendering the endcaps
						#ifndef USE_DASH

							// extend the line bounds to encompass  endcaps
							start.xyz += - worldDir * linewidth * 0.5;
							end.xyz += worldDir * linewidth * 0.5;

							// shift the position of the quad so it hugs the forward edge of the line
							offset.xy -= dir * forwardOffset;
							offset.z += 0.5;

						#endif

						// endcaps
						if ( position.y > 1.0 || position.y < 0.0 ) {

							offset.xy += dir * 2.0 * forwardOffset;

						}

						// adjust for linewidth
						offset *= linewidth * 0.5;

						// set the world position
						worldPos = ( position.y < 0.5 ) ? start : end;
						worldPos.xyz += offset;

						// project the worldpos
						vec4 clip = projectionMatrix * worldPos;

						// shift the depth of the projected points so the line
						// segments overlap neatly
						vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
						clip.z = clipPose.z * clip.w;

					#else

						vec2 offset = vec2( dir.y, - dir.x );
						// undo aspect ratio adjustment
						dir.x /= aspect;
						offset.x /= aspect;

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						// endcaps
						if ( position.y < 0.0 ) {

							offset += - dir;

						} else if ( position.y > 1.0 ) {

							offset += dir;

						}

						// adjust for linewidth
						offset *= linewidth;

						// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
						offset /= resolution.y;

						// select end
						vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

						// back to clip space
						offset *= clip.w;

						clip.xy += offset;

					#endif

					gl_Position = clip;

					vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

					#include <logdepthbuf_vertex>
					#include <clipping_planes_vertex>
					#include <fog_vertex>

				}
			`,fragmentShader:`
				uniform vec3 diffuse;
				uniform float opacity;
				uniform float linewidth;

				#ifdef USE_DASH

					uniform float dashOffset;
					uniform float dashSize;
					uniform float gapSize;

				#endif

				varying float vLineDistance;

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#include <common>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <clipping_planes_pars_fragment>

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
					#else
						varying vec3 vLineColor;
					#endif
				#endif

				vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

					float mua;
					float mub;

					vec3 p13 = p1 - p3;
					vec3 p43 = p4 - p3;

					vec3 p21 = p2 - p1;

					float d1343 = dot( p13, p43 );
					float d4321 = dot( p43, p21 );
					float d1321 = dot( p13, p21 );
					float d4343 = dot( p43, p43 );
					float d2121 = dot( p21, p21 );

					float denom = d2121 * d4343 - d4321 * d4321;

					float numer = d1343 * d4321 - d1321 * d4343;

					mua = numer / denom;
					mua = clamp( mua, 0.0, 1.0 );
					mub = ( d1343 + d4321 * ( mua ) ) / d4343;
					mub = clamp( mub, 0.0, 1.0 );

					return vec2( mua, mub );

				}

				void main() {

					#include <clipping_planes_fragment>

					#ifdef USE_DASH

						if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

						if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

					#endif

					float alpha = opacity;

					#ifdef WORLD_UNITS

						// Find the closest points on the view ray and the line segment
						vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
						vec3 lineDir = worldEnd - worldStart;
						vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

						vec3 p1 = worldStart + lineDir * params.x;
						vec3 p2 = rayEnd * params.y;
						vec3 delta = p1 - p2;
						float len = length( delta );
						float norm = len / linewidth;

						#ifndef USE_DASH

							#ifdef USE_ALPHA_TO_COVERAGE

								float dnorm = fwidth( norm );
								alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

							#else

								if ( norm > 0.5 ) {

									discard;

								}

							#endif

						#endif

					#else

						#ifdef USE_ALPHA_TO_COVERAGE

							// artifacts appear on some hardware if a derivative is taken within a conditional
							float a = vUv.x;
							float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
							float len2 = a * a + b * b;
							float dlen = fwidth( len2 );

							if ( abs( vUv.y ) > 1.0 ) {

								alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

							}

						#else

							if ( abs( vUv.y ) > 1.0 ) {

								float a = vUv.x;
								float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
								float len2 = a * a + b * b;

								if ( len2 > 1.0 ) discard;

							}

						#endif

					#endif

					vec4 diffuseColor = vec4( diffuse, alpha );
					#ifdef USE_COLOR
						#ifdef USE_LINE_COLOR_ALPHA
							diffuseColor *= vLineColor;
						#else
							diffuseColor.rgb *= vLineColor;
						#endif
					#endif

					#include <logdepthbuf_fragment>

					gl_FragColor = diffuseColor;

					#include <tonemapping_fragment>
					#include <${be>=154?`colorspace_fragment`:`encodings_fragment`}>
					#include <fog_fragment>
					#include <premultiplied_alpha_fragment>

				}
			`,clipping:!0}),this.isLineMaterial=!0,this.onBeforeCompile=function(){this.transparent?this.defines.USE_LINE_COLOR_ALPHA=`1`:delete this.defines.USE_LINE_COLOR_ALPHA},Object.defineProperties(this,{color:{enumerable:!0,get:function(){return this.uniforms.diffuse.value},set:function(e){this.uniforms.diffuse.value=e}},worldUnits:{enumerable:!0,get:function(){return`WORLD_UNITS`in this.defines},set:function(e){e===!0?this.defines.WORLD_UNITS=``:delete this.defines.WORLD_UNITS}},linewidth:{enumerable:!0,get:function(){return this.uniforms.linewidth.value},set:function(e){this.uniforms.linewidth.value=e}},dashed:{enumerable:!0,get:function(){return`USE_DASH`in this.defines},set(e){!!e!=`USE_DASH`in this.defines&&(this.needsUpdate=!0),e===!0?this.defines.USE_DASH=``:delete this.defines.USE_DASH}},dashScale:{enumerable:!0,get:function(){return this.uniforms.dashScale.value},set:function(e){this.uniforms.dashScale.value=e}},dashSize:{enumerable:!0,get:function(){return this.uniforms.dashSize.value},set:function(e){this.uniforms.dashSize.value=e}},dashOffset:{enumerable:!0,get:function(){return this.uniforms.dashOffset.value},set:function(e){this.uniforms.dashOffset.value=e}},gapSize:{enumerable:!0,get:function(){return this.uniforms.gapSize.value},set:function(e){this.uniforms.gapSize.value=e}},opacity:{enumerable:!0,get:function(){return this.uniforms.opacity.value},set:function(e){this.uniforms.opacity.value=e}},resolution:{enumerable:!0,get:function(){return this.uniforms.resolution.value},set:function(e){this.uniforms.resolution.value.copy(e)}},alphaToCoverage:{enumerable:!0,get:function(){return`USE_ALPHA_TO_COVERAGE`in this.defines},set:function(e){!!e!=`USE_ALPHA_TO_COVERAGE`in this.defines&&(this.needsUpdate=!0),e===!0?(this.defines.USE_ALPHA_TO_COVERAGE=``,this.extensions.derivatives=!0):(delete this.defines.USE_ALPHA_TO_COVERAGE,this.extensions.derivatives=!1)}}}),this.setValues(e)}},Ke=new j,qe=new w,Je=new w,I=new j,L=new j,R=new j,z=new w,Ye=new D,B=new b,Xe=new w,Ze=new C,Qe=new me,V=new j,H,$e;function et(e,t,n){return V.set(0,0,-t,1).applyMatrix4(e.projectionMatrix),V.multiplyScalar(1/V.w),V.x=$e/n.width,V.y=$e/n.height,V.applyMatrix4(e.projectionMatrixInverse),V.multiplyScalar(1/V.w),Math.abs(Math.max(V.x,V.y))}function U(e,t){let n=e.matrixWorld,r=e.geometry,i=r.attributes.instanceStart,a=r.attributes.instanceEnd,o=Math.min(r.instanceCount,i.count);for(let r=0,s=o;r<s;r++){B.start.fromBufferAttribute(i,r),B.end.fromBufferAttribute(a,r),B.applyMatrix4(n);let o=new w,s=new w;H.distanceSqToSegment(B.start,B.end,s,o),s.distanceTo(o)<$e*.5&&t.push({point:s,pointOnLine:o,distance:H.origin.distanceTo(s),object:e,face:null,faceIndex:r,uv:null,[Ve]:null})}}function tt(e,t,n){let r=t.projectionMatrix,i=e.material.resolution,a=e.matrixWorld,o=e.geometry,s=o.attributes.instanceStart,c=o.attributes.instanceEnd,l=Math.min(o.instanceCount,s.count),u=-t.near;H.at(1,R),R.w=1,R.applyMatrix4(t.matrixWorldInverse),R.applyMatrix4(r),R.multiplyScalar(1/R.w),R.x*=i.x/2,R.y*=i.y/2,R.z=0,z.copy(R),Ye.multiplyMatrices(t.matrixWorldInverse,a);for(let t=0,o=l;t<o;t++){if(I.fromBufferAttribute(s,t),L.fromBufferAttribute(c,t),I.w=1,L.w=1,I.applyMatrix4(Ye),L.applyMatrix4(Ye),I.z>u&&L.z>u)continue;if(I.z>u){let e=I.z-L.z,t=(I.z-u)/e;I.lerp(L,t)}else if(L.z>u){let e=L.z-I.z,t=(L.z-u)/e;L.lerp(I,t)}I.applyMatrix4(r),L.applyMatrix4(r),I.multiplyScalar(1/I.w),L.multiplyScalar(1/L.w),I.x*=i.x/2,I.y*=i.y/2,L.x*=i.x/2,L.y*=i.y/2,B.start.copy(I),B.start.z=0,B.end.copy(L),B.end.z=0;let o=B.closestPointToPointParameter(z,!0);B.at(o,Xe);let l=ge.lerp(I.z,L.z,o),d=l>=-1&&l<=1,f=z.distanceTo(Xe)<$e*.5;if(d&&f){B.start.fromBufferAttribute(s,t),B.end.fromBufferAttribute(c,t),B.start.applyMatrix4(a),B.end.applyMatrix4(a);let r=new w,i=new w;H.distanceSqToSegment(B.start,B.end,i,r),n.push({point:i,pointOnLine:r,distance:H.origin.distanceTo(i),object:e,face:null,faceIndex:t,uv:null,[Ve]:null})}}}var W=class extends E{constructor(e=new Ue,t=new Ge({color:Math.random()*0xffffff})){super(e,t),this.isLineSegments2=!0,this.type=`LineSegments2`}computeLineDistances(){let e=this.geometry,t=e.attributes.instanceStart,n=e.attributes.instanceEnd,r=new Float32Array(2*t.count);for(let e=0,i=0,a=t.count;e<a;e++,i+=2)qe.fromBufferAttribute(t,e),Je.fromBufferAttribute(n,e),r[i]=i===0?0:r[i-1],r[i+1]=r[i]+qe.distanceTo(Je);let i=new x(r,2,1);return e.setAttribute(`instanceDistanceStart`,new ve(i,1,0)),e.setAttribute(`instanceDistanceEnd`,new ve(i,1,1)),this}raycast(e,t){let n=this.material.worldUnits,r=e.camera;r===null&&!n&&console.error(`LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.`);let i=e.params.Line2===void 0?0:e.params.Line2.threshold||0;H=e.ray;let a=this.matrixWorld,o=this.geometry,s=this.material;$e=s.linewidth+i,o.boundingSphere===null&&o.computeBoundingSphere(),Qe.copy(o.boundingSphere).applyMatrix4(a);let c;if(c=n?$e*.5:et(r,Math.max(r.near,Qe.distanceToPoint(H.origin)),s.resolution),Qe.radius+=c,H.intersectsSphere(Qe)===!1)return;o.boundingBox===null&&o.computeBoundingBox(),Ze.copy(o.boundingBox).applyMatrix4(a);let l;l=n?$e*.5:et(r,Math.max(r.near,Ze.distanceToPoint(H.origin)),s.resolution),Ze.expandByScalar(l),H.intersectsBox(Ze)!==!1&&(n?U(this,t):tt(this,r,t))}onBeforeRender(e){let t=this.material.uniforms;t&&t.resolution&&(e.getViewport(Ke),this.material.uniforms.resolution.value.set(Ke.z,Ke.w))}},nt=class extends W{constructor(e=new We,t=new Ge({color:Math.random()*0xffffff})){super(e,t),this.isLine2=!0,this.type=`Line2`}},rt=P.forwardRef(function({points:e,color:t=0xffffff,vertexColors:n,linewidth:r,lineWidth:i,segments:a,dashed:o,...s},c){var l;let u=M(e=>e.size),d=P.useMemo(()=>a?new W:new nt,[a]),[f]=P.useState(()=>new Ge),p=(n==null||(l=n[0])==null?void 0:l.length)===4?4:3,ee=P.useMemo(()=>{let r=a?new Ue:new We,i=e.map(e=>{let t=Array.isArray(e);return e instanceof w||e instanceof j?[e.x,e.y,e.z]:e instanceof O?[e.x,e.y,0]:t&&e.length===3?[e[0],e[1],e[2]]:t&&e.length===2?[e[0],e[1],0]:e});if(r.setPositions(i.flat()),n){t=0xffffff;let e=n.map(e=>e instanceof N?e.toArray():e);r.setColors(e.flat(),p)}return r},[e,a,n,p]);return P.useLayoutEffect(()=>{d.computeLineDistances()},[e,d]),P.useLayoutEffect(()=>{o?f.defines.USE_DASH=``:delete f.defines.USE_DASH,f.needsUpdate=!0},[o,f]),P.useEffect(()=>()=>{ee.dispose(),f.dispose()},[ee]),P.createElement(`primitive`,_e({object:d,ref:c},s),P.createElement(`primitive`,{object:ee,attach:`geometry`}),P.createElement(`primitive`,_e({object:f,attach:`material`,color:t,vertexColors:!!n,resolution:[u.width,u.height],linewidth:r??i??1,dashed:o,transparent:p===4},s)))}),it=P.forwardRef(({threshold:e=15,geometry:t,...n},r)=>{let i=P.useRef(null);P.useImperativeHandle(r,()=>i.current,[]);let a=P.useMemo(()=>[0,0,0,1,0,0],[]),o=P.useRef(null),s=P.useRef(null);return P.useLayoutEffect(()=>{let n=i.current.parent,r=t??n?.geometry;if(!r||o.current===r&&s.current===e)return;o.current=r,s.current=e;let a=new k(r,e).attributes.position.array;i.current.geometry.setPositions(a),i.current.geometry.attributes.instanceStart.needsUpdate=!0,i.current.geometry.attributes.instanceEnd.needsUpdate=!0,i.current.computeLineDistances()}),P.createElement(rt,_e({segments:!0,points:a,ref:i,raycast:()=>null},n))}),at=P.forwardRef((e={enableDamping:!0},t)=>{let{domElement:n,camera:r,makeDefault:i,onChange:a,onStart:o,onEnd:s,...c}=e,l=M(e=>e.invalidate),u=M(e=>e.camera),d=M(e=>e.gl),f=M(e=>e.events),p=M(e=>e.set),ee=M(e=>e.get),te=n||f.connected||d.domElement,m=r||u,h=P.useMemo(()=>new we(m),[m]);return P.useEffect(()=>{h.connect(te);let e=e=>{l(),a&&a(e)};return h.addEventListener(`change`,e),o&&h.addEventListener(`start`,o),s&&h.addEventListener(`end`,s),()=>{h.dispose(),h.removeEventListener(`change`,e),o&&h.removeEventListener(`start`,o),s&&h.removeEventListener(`end`,s)}},[a,o,s,h,l,te]),P.useEffect(()=>{if(i){let e=ee().controls;return p({controls:h}),()=>p({controls:e})}},[i,h]),he(()=>h.update(),-1),P.createElement(`primitive`,_e({ref:t,object:h,enableDamping:!0},c))}),G=a(),K=e=>e-500,q=e=>e-300,ot=9,J={ground:`#141518`,groundLine:`#222428`,floor:`#8a919c`,floorLine:`#9aa1ab`,wall:`#d9dde3`,obj:`#b4bac3`,objDark:`#6c737e`,edge:`#eef1f5`,landside:`#5f6672`,roof:`#a3a9b2`},Y={active:`#9db7ff`,delayed:`#e2c27a`,final:`#e48a8a`,open:`#a9d6bd`,none:`#c9ced6`};function st(e,t=0){let n=[];for(let[r,i,a,o]of e)n.push(K(r),t,q(i),K(a),t,q(o));let r=new Ce;return r.setAttribute(`position`,new y(n,3)),r}function X(){let e=[[g.x0,g.y0+14],[g.x0+14,g.y0]];for(let t of u){let n={x0:t.x0-30,x1:t.x1+30,y0:t.y0-12,y1:t.y0+40};e.push([t.x0,g.y0],[t.x0,n.y1],[n.x0,n.y1],[n.x0,n.y0+14],[n.x0+14,n.y0],[n.x1-14,n.y0],[n.x1,n.y0+14],[n.x1,n.y1],[t.x1,n.y1],[t.x1,g.y0])}return e.push([g.x1-14,g.y0],[g.x1,g.y0+14],[g.x1,g.y1-14],[g.x1-14,g.y1],[_.x1,g.y1],[_.x1,_.y1],[_.x0,_.y1],[_.x0,g.y1],[g.x0+14,g.y1],[g.x0,g.y1-14]),e}function Z({x:e,y:t,w:n,d:r,h:i,color:a=J.obj,z0:o=0,edges:s=!0,opacity:c}){return(0,G.jsxs)(`mesh`,{position:[K(e),o+i/2,q(t)],castShadow:!c,receiveShadow:!0,children:[(0,G.jsx)(`boxGeometry`,{args:[n,i,r]}),(0,G.jsx)(`meshStandardMaterial`,{color:a,roughness:.9,transparent:!!c,opacity:c??1}),s&&(0,G.jsx)(it,{color:J.edge,threshold:20,transparent:!0,opacity:.5})]})}var ct=[{key:`bl`,x:70,y:472,w:330,d:40,h:14},{key:`br`,x:600,y:472,w:250,d:40,h:14},{key:`ab`,x:268,y:290,w:156,d:38,h:12},{key:`bc`,x:576,y:290,w:156,d:38,h:12},{key:`r`,x:962,y:406,w:26,d:58,h:16}];function lt(){let e=(0,P.useMemo)(()=>{let e=new S;[[-20,-10],[1020,-10],[1020,500],[660,500],[660,470],[340,470],[340,500],[-20,500]].forEach(([t,n],r)=>r?e.lineTo(K(t),-q(n)):e.moveTo(K(t),-q(n))),e.closePath();let t=new ce(e);return t.rotateX(-Math.PI/2),t},[]),t=(0,P.useMemo)(()=>{let e=[];for(let t of l){if(t.side===`bottom`){e.push([t.x-24,t.y+30,t.x-24,t.y+110],[t.x+24,t.y+30,t.x+24,t.y+110],[t.x-24,t.y+110,t.x+24,t.y+110]);continue}let n=t.side===`left`?-1:1,r=t.x+n*34,i=t.x+n*120;e.push([r,t.y-28,i,t.y-28],[r,t.y+28,i,t.y+28],[i,t.y-28,i,t.y+28])}return st(e,.25)},[]),n=(0,P.useMemo)(()=>{let e=[[-10,12,1010,12]];for(let t of l){if(t.side===`bottom`)continue;let n=t.side===`left`?-1:1;e.push([t.x+n*38,t.y,t.x+n*116,t.y],[t.x+n*116,t.y,t.x+n*116,12])}return st(e,.3)},[]),r=(0,P.useMemo)(()=>{let e=[];e.push([120,628,880,628],[120,676,880,676]);for(let t=120;t<880;t+=24)e.push([t,652,t+12,652]);e.push([-34,-20,1034,-20],[-34,-20,-34,512],[1034,-20,1034,512],[-34,512,330,512],[670,512,1034,512]);for(let[t,n]of[[120,300],[700,880]])for(let r of[700,730,760]){e.push([t,r,n,r]);for(let i=t;i<=n;i+=9)e.push([i,r-9,i,r+9])}return st(e,.3)},[]);return(0,G.jsxs)(`group`,{position:[0,-3.2,0],children:[(0,G.jsxs)(`mesh`,{"rotation-x":-Math.PI/2,receiveShadow:!0,children:[(0,G.jsx)(`planeGeometry`,{args:[4e3,3e3]}),(0,G.jsx)(`meshStandardMaterial`,{color:J.ground,roughness:1})]}),(0,G.jsx)(`mesh`,{geometry:e,position:[0,.1,0],receiveShadow:!0,children:(0,G.jsx)(`meshStandardMaterial`,{color:`#1d1f23`,roughness:1})}),(0,G.jsx)(`lineSegments`,{geometry:t,children:(0,G.jsx)(`lineBasicMaterial`,{color:`#4a5363`})}),(0,G.jsx)(`lineSegments`,{geometry:n,children:(0,G.jsx)(`lineBasicMaterial`,{color:`#8a7a4a`,transparent:!0,opacity:.55})}),(0,G.jsx)(`lineSegments`,{geometry:r,children:(0,G.jsx)(`lineBasicMaterial`,{color:`#3a4252`})})]})}function ut(){let e=(0,P.useMemo)(X,[]),t=(0,P.useMemo)(()=>{let t=new S;e.forEach(([e,n],r)=>r?t.lineTo(K(e),-q(n)):t.moveTo(K(e),-q(n))),t.closePath();let n=new ue(t,{depth:3,bevelEnabled:!1});return n.rotateX(-Math.PI/2),n.translate(0,-3,0),n},[e]),n=(0,P.useMemo)(()=>e.map(([t,n],r)=>{let[i,a]=e[(r+1)%e.length];return{x:(t+i)/2,y:(n+a)/2,len:Math.hypot(i-t,a-n)+1.4,rot:-Math.atan2(a-n,i-t)}}),[e]),r=(0,P.useMemo)(()=>{let e=[];for(let t=g.x0+16;t<g.x1;t+=16)e.push([t,g.y0+2,t,g.y1-2]);for(let t=g.y0+16;t<g.y1;t+=16)e.push([g.x0+2,t,g.x1-2,t]);for(let t of u){for(let n=t.y0+44;n<g.y0;n+=16)e.push([t.x0+2,n,t.x1-2,n]);for(let n=t.x0+16;n<t.x1;n+=16)e.push([n,t.y0+40,n,g.y0])}return st(e,.15)},[]),i=(0,P.useMemo)(()=>{let e=[];for(let t=g.x0+40;t<g.x1-20;t+=40)e.push([t,g.y0+46],[t,g.y1-46]);for(let t of u)for(let n=t.y0+70;n<g.y0;n+=40)e.push([t.cx-22,n],[t.cx+22,n]);return e},[]),a=(0,P.useMemo)(()=>te.flatMap(e=>{let t=Math.max(3,Math.round(e.w/26)),n=e.w/t;return Array.from({length:t},(t,r)=>({key:`${e.name}${r}`,x:e.x+n*r+n/2,y:e.y+e.h/2,w:n-2.5,d:e.h-10}))}),[]);return(0,G.jsxs)(`group`,{children:[(0,G.jsx)(`mesh`,{geometry:t,receiveShadow:!0,children:(0,G.jsx)(`meshStandardMaterial`,{color:J.floor,roughness:.95})}),(0,G.jsx)(`lineSegments`,{geometry:r,children:(0,G.jsx)(`lineBasicMaterial`,{color:J.floorLine,transparent:!0,opacity:.35})}),n.map((e,t)=>(0,G.jsxs)(`mesh`,{position:[K(e.x),ot/2,q(e.y)],"rotation-y":e.rot,castShadow:!0,receiveShadow:!0,children:[(0,G.jsx)(`boxGeometry`,{args:[e.len,ot,1.8]}),(0,G.jsx)(`meshStandardMaterial`,{color:J.wall,roughness:.7})]},t)),i.map(([e,t])=>(0,G.jsx)(Z,{x:e,y:t,w:3,d:3,h:ot,color:J.wall,edges:!1},`${e}-${t}`)),ct.map(e=>(0,G.jsxs)(`group`,{children:[(0,G.jsx)(Z,{x:e.x+e.w/2,y:e.y+e.d/2,w:e.w,d:e.d,h:e.h,color:J.roof}),Array.from({length:Math.floor(e.w/34)},(t,n)=>(0,G.jsx)(Z,{x:e.x+17+n*34,y:e.y+e.d/2,w:12,d:Math.min(10,e.d-10),h:2.5,color:J.objDark,z0:e.h,edges:!0},n))]},e.key)),u.map(e=>(0,G.jsxs)(`group`,{children:[(0,G.jsx)(Z,{x:e.cx-6,y:(e.y0+90+g.y0-20)/2,w:6,d:g.y0-20-(e.y0+90),h:1.6,color:J.objDark}),(0,G.jsx)(Z,{x:e.cx+6,y:(e.y0+90+g.y0-20)/2,w:6,d:g.y0-20-(e.y0+90),h:1.6,color:J.objDark}),(0,G.jsx)(Z,{x:e.cx,y:g.y0-2,w:30,d:14,h:8,color:J.obj})]},e.id)),a.map(e=>(0,G.jsx)(Z,{x:e.x,y:e.y,w:e.w,d:e.d,h:4,color:J.obj},e.key)),te.map(e=>(0,G.jsx)(Be,{position:[K(e.x+e.w/2),7,q(e.y+e.h/2)],center:!0,className:`m3-place`,zIndexRange:[10,0],children:e.name},e.name)),[486,500,514].map(e=>(0,G.jsx)(Z,{x:e,y:g.y1-16,w:8,d:26,h:3,color:J.objDark},e)),[438,466,494,522,550].map(e=>(0,G.jsxs)(`group`,{children:[(0,G.jsx)(Z,{x:e,y:_.y0+44,w:5,d:34,h:3,color:J.objDark,edges:!1}),(0,G.jsx)(Z,{x:e,y:_.y0+40,w:11,d:6,h:9,color:J.obj})]},e)),(0,G.jsx)(Z,{x:500,y:_.y1+27,w:400,d:54,h:2,color:J.landside,edges:!1}),[330,380,430,570,620,670].map(e=>(0,G.jsxs)(`group`,{children:[(0,G.jsx)(Z,{x:e,y:_.y1+18,w:32,d:4,h:4,color:J.obj,z0:2}),(0,G.jsx)(Z,{x:e,y:_.y1+26,w:32,d:2,h:1.5,color:J.objDark,z0:2,edges:!1})]},e))]})}function dt({world:e,active:t}){return(0,G.jsx)(`group`,{children:l.map(n=>{let r=e.flights.find(e=>e.gate===n.id),i=n.side===`left`?1:n.side===`right`?-1:0,a=n.side===`bottom`?-1:0,o=r?r.id===t?Y.active:r.status===`Delayed`?Y.delayed:r.status===`Final call`?Y.final:Y.open:Y.none,s={x:n.x-i*18,y:n.y-a*18},c=[0,1,2,3,4].map(e=>({x:n.x+i*(24+e*5),y:n.y+a*(24+e*5)}));return(0,G.jsxs)(`group`,{children:[(0,G.jsx)(Z,{x:s.x,y:s.y,w:i?32:5,d:i?5:32,h:5,color:J.obj,z0:2}),(0,G.jsx)(Z,{x:n.x-i*34,y:n.y-a*34,w:7,d:7,h:6,color:J.obj,z0:2}),(0,G.jsx)(Z,{x:n.x+i*1.6,y:n.y+a*1.6,w:i?1.2:16,d:i?16:1.2,h:9.6,color:o,edges:!1}),(0,G.jsx)(Z,{x:n.x+i*10,y:n.y+a*10+(i?-14:0),w:i?3:10,d:i?10:3,h:4,color:J.objDark,edges:!1}),c.map((e,t)=>(0,G.jsx)(Z,{x:e.x,y:e.y,w:i?1.6:24,d:i?24:1.6,h:2.4,color:J.obj,edges:!1},t)),(0,G.jsx)(Z,{x:n.x+i*50,y:n.y+a*50,w:i?.8:44,d:i?44:.8,h:7,color:`#dfe8f5`,edges:!1,opacity:.35}),(0,G.jsxs)(Be,{position:[K(n.x+i*16),12,q(n.y+a*16-(i?22:0))],center:!0,className:`m3-gate ${r?`has`:``}`,zIndexRange:[20,10],children:[(0,G.jsx)(`b`,{children:n.id}),r&&(0,G.jsx)(`span`,{children:r.code})]})]},n.id)})})}function ft({crowd:e,hit:t}){let n=(0,P.useRef)(null),r=e.walkers.length,i=(0,P.useMemo)(()=>new de,[]),a=(0,P.useMemo)(()=>new N(`#e9ecf1`),[]),o=(0,P.useMemo)(()=>new N(Y.active),[]);return he(()=>{let r=n.current;r&&(e.walkers.forEach((e,n)=>{i.position.set(K(e.x),1,q(e.y)),i.updateMatrix(),r.setMatrixAt(n,i.matrix),r.setColorAt(n,t.has(e.id)?o:a)}),r.instanceMatrix.needsUpdate=!0,r.instanceColor&&(r.instanceColor.needsUpdate=!0))}),(0,G.jsxs)(`instancedMesh`,{ref:n,args:[void 0,void 0,r],children:[(0,G.jsx)(`cylinderGeometry`,{args:[1.8,1.8,1.2,12]}),(0,G.jsx)(`meshBasicMaterial`,{transparent:!0,opacity:.85})]})}function pt({crowd:e,named:t}){let{canvas:n,tex:r}=(0,P.useMemo)(()=>{let e=document.createElement(`canvas`);e.width=500,e.height=300;let t=new Se(e);return t.colorSpace=pe,{canvas:e,tex:t}},[]),i=(0,P.useRef)(0);return he(({clock:a})=>{if(a.elapsedTime-i.current<.5)return;i.current=a.elapsedTime;let o=new Float32Array(1500),s=[...e.walkers,...t];for(let e of s){let t=Math.floor(e.x/20),n=Math.floor(e.y/20);for(let e=-1;e<=1;e++)for(let r=-1;r<=1;r++){let i=t+r,a=n+e;i<0||a<0||i>=50||a>=30||(o[a*50+i]+=r===0&&e===0?1:r===0||e===0?.45:.25)}}let c=Math.min(1,200/s.length),l=n.getContext(`2d`);l.clearRect(0,0,500,300),l.filter=`blur(6px)`;for(let e=0;e<30;e++)for(let t=0;t<50;t++){let n=o[e*50+t]*c;n<1.2||(l.globalAlpha=Math.min(.42,.1+n*.05),l.fillStyle=h.find(([e])=>n<e)[1],l.fillRect(t*10,e*10,10,10))}l.filter=`none`,r.needsUpdate=!0}),(0,G.jsxs)(`mesh`,{position:[0,.5,0],"rotation-x":-Math.PI/2,children:[(0,G.jsx)(`planeGeometry`,{args:[1e3,600]}),(0,G.jsx)(`meshBasicMaterial`,{map:r,transparent:!0,depthWrite:!1})]})}function mt({p:e,hit:t,alert:n,listen:r,show:i}){let a=(0,P.useRef)(null);he(({clock:e})=>{a.current&&a.current.scale.setScalar(1+.3*Math.sin(e.elapsedTime*4))});let o=n?`#ef6b6b`:t?Y.active:`#ffffff`;return(0,G.jsxs)(`group`,{position:[K(e.x),0,q(e.y)],children:[(0,G.jsxs)(`mesh`,{position:[0,1.2,0],children:[(0,G.jsx)(`cylinderGeometry`,{args:[3.4,3.4,1.6,20]}),(0,G.jsx)(`meshBasicMaterial`,{color:o})]}),(0,G.jsxs)(`mesh`,{position:[0,.9,0],"rotation-x":-Math.PI/2,children:[(0,G.jsx)(`ringGeometry`,{args:[3.4,4.4,24]}),(0,G.jsx)(`meshBasicMaterial`,{color:`#1a202b`})]}),(0,G.jsxs)(`mesh`,{ref:a,visible:t||n,position:[0,.8,0],"rotation-x":-Math.PI/2,children:[(0,G.jsx)(`ringGeometry`,{args:[8,8.8,40]}),(0,G.jsx)(`meshBasicMaterial`,{color:o,transparent:!0,opacity:.7})]}),(0,G.jsxs)(`mesh`,{visible:r,position:[0,.8,0],"rotation-x":-Math.PI/2,children:[(0,G.jsx)(`ringGeometry`,{args:[11,11.6,48]}),(0,G.jsx)(`meshBasicMaterial`,{color:`#ffffff`,transparent:!0,opacity:.8})]})]})}function ht({named:e,onMove:t}){let n=(0,P.useRef)(null),r=M(e=>e.controls),i=(0,P.useRef)(e);i.current=e;let a=e=>({x:e.point.x+500,y:e.point.z+300});return(0,G.jsxs)(`mesh`,{position:[0,1,0],"rotation-x":-Math.PI/2,onPointerDown:e=>{let t=a(e),o=null,s=24;for(let e of i.current){let n=Math.hypot(e.x-t.x,e.y-t.y);n<s&&(s=n,o=e)}o&&(e.stopPropagation(),r&&(r.enabled=!1),n.current=o.id,e.target.setPointerCapture(e.pointerId))},onPointerMove:e=>{if(!n.current)return;let r=a(e),i=d(r.x,r.y);t(n.current,i.x,i.y)},onPointerUp:e=>{n.current&&(n.current=null,r&&(r.enabled=!0),e.target.releasePointerCapture(e.pointerId))},children:[(0,G.jsx)(`planeGeometry`,{args:[2400,1600]}),(0,G.jsx)(`meshBasicMaterial`,{transparent:!0,opacity:0,depthWrite:!1})]})}function gt({viewKey:e}){let{camera:t,size:n,controls:r}=M();return(0,P.useEffect)(()=>{let e=t;e.position.set(0,1e3,260),e.lookAt(0,0,20),e.zoom=Math.min(n.width/1120,n.height/760),e.updateProjectionMatrix();let i=r;i&&(i.target.set(0,0,20),i.update())},[t,n,r,e]),null}function _t({world:e,crowd:t,hit:n,density:r,listen:i,alertId:a,activeFlight:o,onMove:s,viewKey:c=0}){let l=e.pax.filter(e=>!e.crowd);return(0,G.jsxs)(ye,{orthographic:!0,shadows:`soft`,dpr:[1,2],camera:{near:1,far:4e3},className:`m3`,gl:{antialias:!0},children:[(0,G.jsx)(at,{makeDefault:!0,enableRotate:!1,enableDamping:!1,zoomToCursor:!0,minZoom:.35,maxZoom:6,target:[0,0,20]}),(0,G.jsx)(gt,{viewKey:c}),(0,G.jsx)(`color`,{attach:`background`,args:[J.ground]}),(0,G.jsx)(`ambientLight`,{intensity:.75}),(0,G.jsx)(`hemisphereLight`,{args:[`#ffffff`,`#3a4250`,.45]}),(0,G.jsx)(`directionalLight`,{position:[-300,600,-220],intensity:1.5,castShadow:!0,"shadow-mapSize":[2048,2048],"shadow-camera-left":-600,"shadow-camera-right":600,"shadow-camera-top":420,"shadow-camera-bottom":-420,"shadow-camera-near":10,"shadow-camera-far":1800,"shadow-bias":-6e-4}),(0,G.jsx)(lt,{}),(0,G.jsx)(ht,{named:l,onMove:s}),(0,G.jsx)(ut,{}),(0,G.jsx)(dt,{world:e,active:o}),r&&(0,G.jsx)(pt,{crowd:t,named:l}),(0,G.jsx)(ft,{crowd:t,hit:n}),l.map(e=>(0,G.jsx)(mt,{p:e,hit:n.has(e.id),alert:Array.isArray(a)?a.includes(e.id):e.id===a,listen:e.id===i,show:n.has(e.id)||e.id===i||!!e.family},e.id))]})}var vt=`2026-12-12`,yt=60,bt={OS455:{airline:`OS`,number:`455`,dest:`LHR`,type:`A320`,reg:`OE-LBO`,stand:`12`,booked:142,seats:174},AZ133:{airline:`AZ`,number:`133`,dest:`FCO`,type:`A319`,reg:`EI-IMB`,stand:`21`,booked:118,seats:144},LH908:{airline:`LH`,number:`908`,dest:`MUC`,type:`CRJ9`,reg:`D-ACNA`,stand:`04`,booked:71,seats:90},AF1238:{airline:`AF`,number:`1238`,dest:`CDG`,type:`A318`,reg:`F-GUGA`,stand:`31`,booked:109,seats:131},NH206:{airline:`NH`,number:`206`,dest:`HND`,type:`B789`,reg:`JA882A`,stand:`35`,booked:214,seats:246},IB3121:{airline:`IB`,number:`3121`,dest:`MAD`,type:`A20N`,reg:`EC-NAZ`,stand:`15`,booked:156,seats:186}},xt=e=>e.boarding+30,St=e=>xt(e)+e.delay,Ct={"On time":`SCH`,Delayed:`DLY`,Boarding:`BRD`,"Final call":`FNL`},wt=[[`LH908`,`delay`],[`OS455`,`boarding`],[`AZ133`,`gate_change`],[`OS455`,`final_call`],[`AF1238`,`delay`],[`NH206`,`gate_change`],[`LH908`,`boarding`],[`IB3121`,`delay`],[`AZ133`,`boarding`],[`LH908`,`final_call`],[`AF1238`,`delay`],[`NH206`,`delay`],[`AZ133`,`final_call`],[`IB3121`,`gate_change`],[`AF1238`,`boarding`],[`NH206`,`boarding`],[`AF1238`,`final_call`],[`IB3121`,`boarding`],[`NH206`,`final_call`],[`IB3121`,`final_call`]];function Tt(e,t){for(let n=t;n<wt.length;n++){let[t,r]=wt[n],i=e.flights.find(e=>e.id===t);if(i&&i.status!==`Final call`&&(r!==`final_call`||i.status===`Boarding`)&&(r!==`delay`&&r!==`gate_change`||i.status!==`Boarding`))return{at:n,flight:t,event:r}}return null}var Et=e=>`${String(Math.floor(e/60)%24).padStart(2,`0`)}:${String(Math.floor(e%60)).padStart(2,`0`)}`,Dt=e=>`${vt}T${Et(e-yt)}:00Z`;function Ot(e,t){let n=[];return e.status!==t.status&&n.push({field:`OperationalStatus`,from:Ct[e.status],to:Ct[t.status]}),e.gate!==t.gate&&n.push({field:`Gate`,from:e.gate,to:t.gate}),e.delay!==t.delay&&n.push({field:`OFB EST`,from:Et(St(e)),to:Et(St(t))}),n}function kt(e,t,n,r,i,a,o){let s=r.flights.find(e=>e.id===a),c=i.flights.find(e=>e.id===a),l=bt[a],u=`NVA-${vt.replace(/-/g,``)}-${String(e).padStart(5,`0`)}`,d=`${vt}T${Et(t-yt)}:${n.slice(6,8)||`00`}Z`,f=c.status===`Boarding`||c.status===`Final call`?`\n      <OperationTime OperationQualifier="BRD" TimeType="ACT">${d}</OperationTime>`:``,p=`<IATA_AIDX_FlightLegNotifRQ TimeStamp="${d}" Version="21.3" TransactionIdentifier="${u}">
  <Originator CompanyShortName="NVA" TravelSector="Airport"/>
  <FlightLeg>
    <LegIdentifier>
      <Airline CodeContext="IATA">${l.airline}</Airline>
      <FlightNumber>${l.number}</FlightNumber>
      <DepartureAirport CodeContext="IATA">NVA</DepartureAirport>
      <ArrivalAirport CodeContext="IATA">${l.dest}</ArrivalAirport>
      <OriginDate>${vt}</OriginDate>
    </LegIdentifier>
    <LegData>
      <OperationalStatus>${Ct[c.status]}</OperationalStatus>
      <ServiceType>J</ServiceType>
      <AirportResources Usage="Actual">
        <Resource DepartureOrArrival="Departure">
          <AircraftParkingPosition>${l.stand}</AircraftParkingPosition>
          <Gate>${c.gate}</Gate>
        </Resource>
      </AirportResources>
      <OperationTime OperationQualifier="OFB" TimeType="SCT">${Dt(xt(c))}</OperationTime>
      <OperationTime OperationQualifier="OFB" TimeType="EST">${Dt(St(c))}</OperationTime>${f}
      <AircraftInfo>
        <AircraftType>${l.type}</AircraftType>
        <Registration>${l.reg}</Registration>
      </AircraftInfo>
      <PaxCount Qualifier="Booked">${l.booked}</PaxCount>
    </LegData>
  </FlightLeg>
</IATA_AIDX_FlightLegNotifRQ>`;return{seq:e,time:n,txn:u,flight:a,code:c.code,event:o,changes:Ot(s,c),xml:p}}var At=1,jt=1400,Mt=10,Nt=860,Pt=25,Ft={assist:`Needs assistance`,family:`Families with children`,battery:`Clip battery low`},It=15,Lt=[{id:`evac`,label:`Evacuation`,text:`Emergency: please evacuate the terminal calmly through the nearest exit.`},{id:`shelter`,label:`Shelter in place`,text:`Emergency: please stay where you are and follow the instructions of airport staff.`},{id:`security`,label:`Security incident`,text:`Emergency: the security checkpoint is closed. Please move away from the checkpoint area.`},{id:`custom`,label:`Custom text`,text:``}],Rt={delay:`DELAY`,gate:`GATE CHANGE`,boarding:`BOARDING`,final:`FINAL CALL`,family:`FAMILY`,emergency:`EMERGENCY`,page:`PAGING`,manual:`MANUAL`},zt=e=>{let t=e.title.toLowerCase();return e.kind===`emergency`||t.startsWith(`emergency`)?`emergency`:e.source===`proximity`?`family`:t.startsWith(`name paging`)?`page`:t.startsWith(`final`)?`final`:t.startsWith(`gate change`)?`gate`:t.startsWith(`delay`)||t.startsWith(`back on time`)?`delay`:t.startsWith(`boarding`)?`boarding`:`manual`},Bt={aodb:`Flight database`,mic:`Manual announcement`,proximity:`Family mode · automatic`,wayfinding:`Wayfinding`,device:`Passenger setting`},Vt=[[`ops`,`Operations`,`ops`],[`announce`,`Announce`,`announce`],[`pax`,`Passengers`,`pax`]],Ht=[[`flights`,`Departures`],[`aodb`,`Flight database`],[`group`,`Group`]],Ut={en:e=>`${e.name}, please come to gate ${e.gate} now. Your flight to ${e.city} is waiting for you. It’s about ${e.walk} minutes on foot.`,de:e=>`${e.name}, bitte komm jetzt zu Gate ${e.gate}. Dein Flug nach ${e.city} wartet auf dich. Es sind etwa ${e.walk} Minuten zu Fuß.`,it:e=>`${e.name}, vai subito al gate ${e.gate}. Il tuo volo per ${e.city} ti sta aspettando. Sono circa ${e.walk} minuti a piedi.`,fr:e=>`${e.name}, merci de vous rendre porte ${e.gate} maintenant. Votre vol pour ${e.city} vous attend. Environ ${e.walk} minutes à pied.`,es:e=>`${e.name}, ve ahora a la puerta ${e.gate}. Tu vuelo a ${e.city} te está esperando. Son unos ${e.walk} minutos a pie.`,ja:e=>`${e.name}さん、今すぐ${e.gate}番ゲートへお越しください。${e.city}行きの便がお待ちしています。歩いて約${e.walk}分です。`},Wt=e=>`${String(Math.floor(e/60)%24).padStart(2,`0`)}:${String(Math.floor(e%60)).padStart(2,`0`)}`,Gt=e=>`${Wt(e)}:${String(Math.floor(e*60%60)).padStart(2,`0`)}`,Q=e=>e.toLocaleString(`en-GB`),$=e=>e.reduce((e,t)=>e+(t?t.crowd?At:1:0),0);function Kt(){let[t,n]=(0,P.useState)(`ops`),[a,s]=(0,P.useState)(`flights`),[l,u]=(0,P.useState)(c),[h,g]=(0,P.useState)([]),[_,v]=(0,P.useState)([]),[se,y]=(0,P.useState)(null),[ce,le]=(0,P.useState)(!1),[ue,b]=(0,P.useState)(`all`),[de,x]=(0,P.useState)(``),[fe,pe]=(0,P.useState)(``),[S,me]=(0,P.useState)(null),[C,w]=(0,P.useState)(``),[he,T]=(0,P.useState)({}),E=(0,P.useRef)(new Set),[D,O]=(0,P.useState)(``),[k,A]=(0,P.useState)(`speaker`),[ge,_e]=(0,P.useState)(``),[j,ve]=(0,P.useState)(``),[ye,be]=(0,P.useState)(``),[xe,M]=(0,P.useState)(null),[N,Se]=(0,P.useState)(!1),[Ce,we]=(0,P.useState)(!1),[Te,Ee]=(0,P.useState)(`evac`),[De,Oe]=(0,P.useState)(Lt[0].text),[ke,Ae]=(0,P.useState)(`both`),[je,Me]=(0,P.useState)(`both`),[Ne,Pe]=(0,P.useState)(Nt),[Fe,Ie]=(0,P.useState)(!0),[Le,Re]=(0,P.useState)(!0),[ze,Be]=(0,P.useState)(!0),[Ve,He]=(0,P.useState)(0),[F,Ue]=(0,P.useState)(!0),[We,Ge]=(0,P.useState)(!0),[Ke,qe]=(0,P.useState)(!0),[Je,I]=(0,P.useState)(!0),[L,R]=(0,P.useState)(!1),[z,Ye]=(0,P.useState)(!0),[B,Xe]=(0,P.useState)(!1),[Ze,Qe]=(0,P.useState)(0),[V,H]=(0,P.useState)(`flight:AZ133`),[$e,et]=(0,P.useState)({child:!0,flights:!0,families:!0,care:!0,devices:!0,languages:!1}),U=(0,P.useRef)(l);U.current=l;let tt=(0,P.useRef)(!1),W=(0,P.useRef)(Nt),nt=(0,P.useRef)(null),rt=(0,P.useRef)(1e5),it=(0,P.useRef)(null);it.current||=new ie(l);let at=(0,P.useRef)({hit:new Set,density:Fe});(0,P.useEffect)(()=>(i(),()=>r()),[]),(0,P.useEffect)(()=>{let e=0,t=performance.now(),n=0,r=i=>{let a=Math.min(.1,(i-t)/1e3);t=i;let o=it.current;if(o.step(a,U.current),W.current+=a/60,n+=a,n>1){n=0;let e=new Map(o.walkers.map(e=>[e.id,e])),t={...U.current,pax:U.current.pax.map(t=>{let n=e.get(t.id);return n?{...t,x:Math.round(n.x),y:Math.round(n.y)}:t})};U.current=t,u(t),Pe(W.current)}if(nt.current){let e=at.current,t=o.walkers.map(t=>({x:t.x,y:t.y,state:+!!e.hit.has(t.id)}));ee(nt.current,t,[...o.walkers,...U.current.pax.filter(e=>!e.crowd)],{people:!0,density:e.density},i/1e3)}e=requestAnimationFrame(r)};return e=requestAnimationFrame(r),()=>cancelAnimationFrame(e)},[]),(0,P.useEffect)(()=>{let e=e=>{let t=e.target;if(t.tagName===`INPUT`||t.tagName===`TEXTAREA`||t.tagName===`SELECT`)return;let r=[`1`,`2`,`3`].indexOf(e.key);r>=0&&n(Vt[r][0])};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[]);let K=h[0],[q,ot]=(0,P.useState)(!1);(0,P.useEffect)(()=>{if(!K)return;ot(!0);let e=setTimeout(()=>ot(!1),3500);return()=>clearTimeout(e)},[K?.id]);let J=(0,P.useMemo)(()=>new Set(q?K?.deliveries.map(e=>e.to)??[]:[]),[K,q]);at.current={hit:J,density:Fe};let Y=(0,P.useMemo)(()=>Object.fromEntries(l.pax.map(e=>[e.id,e])),[l]),st=(0,P.useMemo)(()=>l.pax.filter(e=>!e.crowd),[l]),X=$(l.pax),Z=e=>$(e.deliveries.map(e=>Y[e.to]));function ct(e,t){e&&(t&&(U.current=t,u(t)),e.time=Gt(W.current),g(t=>[e,...t].slice(0,40)),e.flight&&(e.kind===`gate_change`||e.kind===`boarding`||e.kind===`final_call`)&&it.current.sendFlight(e.flight,(t??U.current).flights.find(t=>t.id===e.flight).gate),e.kind===`emergency`&&Se(!0))}let lt=(0,P.useRef)(0),ut=(0,P.useRef)(0);(0,P.useEffect)(()=>{if(!z)return;let e=setInterval(()=>{let e=U.current,t=Tt(e,lt.current);if(!t){le(!0);return}lt.current=t.at+1;let n=ne(e,t.flight,t.event),r=kt(++ut.current,W.current,Gt(W.current),e,n.world,t.flight,t.event);r.itemId=n.item.id,v(e=>[r,...e].slice(0,60)),ct(n.item,n.world)},It*1e3);return()=>clearInterval(e)},[z]),(0,P.useEffect)(()=>{if(!z)return;let e=()=>{let e=U.current,t=e.pax.filter(e=>e.role===`child`&&e.guardian&&e.id!==`max`),n=t.filter(e=>E.current.has(e.id)),r=t.filter(e=>!E.current.has(e.id)),i=n.length>0&&(n.length>=2||!r.length||Math.random()<.35),a=i?n[0]:r[Math.floor(Math.random()*r.length)];if(!a)return;let o=e.pax.find(e=>e.id===a.guardian),s;if(i)s={x:o.x+12,y:o.y+8};else{let e=Math.random()*Math.PI*2,t=(55+Math.random()*40)/re;s=d(o.x+Math.cos(e)*t,o.y+Math.sin(e)*t),Math.hypot(s.x-o.x,s.y-o.y)<=35&&(s=d(o.x-t,o.y))}let c={...e,pax:e.pax.map(e=>e.id===a.id?{...e,...s}:e)};U.current=c,u(c),i?E.current.delete(a.id):E.current.add(a.id),T(e=>({...e,[a.id]:i?``:Gt(W.current)})),ct(p(c,a.id,i))},t=setTimeout(e,4e3),n=setInterval(e,22e3);return()=>{clearTimeout(t),clearInterval(n)}},[z]);let dt=(e,t,n)=>{let r=t.trim();if(n===`speaker`)return r?{...m(e,r,{kind:`all`}).item,title:`Loudspeakers · everyone`,rule:`loudspeakers + every Aside device`}:null;if(n.startsWith(`pax:`)){let t=e.pax.find(e=>e.id===n.slice(4)),i=t&&e.flights.find(e=>e.id===t.flight);if(!t||!i)return null;let a={name:t.name,city:ae[i.city]?.[t.lang]??i.city,gate:i.gate,walk:oe(t,i.gate).minutes};return{id:++rt.current,time:``,source:`mic`,title:`Name paging · ${t.name} ${t.surname}`,original:r||`Passenger ${t.name} ${t.surname}, travelling to ${i.city}, please come to gate ${i.gate} immediately.`,rule:`passenger = ${t.name} ${t.surname}`,audience:`targeted`,deliveries:[r?{to:t.id,lang:`en`,text:`${t.name}, ${r.charAt(0).toLowerCase()}${r.slice(1)}`}:{to:t.id,lang:t.lang,text:Ut[t.lang](a)}],total:e.pax.length}}if(!r)return null;if(n===`group`){let t=j?new Set(f(e,j).map(e=>e.id)):null,n=e.flights.find(e=>e.id===ge),i=e.pax.filter(e=>(!ge||e.flight===ge)&&(!t||t.has(e.id))&&(!ye||(ye===`assist`?!!e.needs:ye===`family`?!!e.family:e.device===`clip`&&(e.battery??100)<Pt))),a=[n&&`${n.code} → ${n.city}`,j&&`near ${j}`,ye&&Ft[ye]].filter(Boolean);return{id:++rt.current,time:``,source:`mic`,title:`Relayed · ${a.length?a.join(` · `):`all Aside users`}`,original:r,rule:a.length?a.join(` AND `):`every Aside user · loudspeakers stay silent`,audience:`targeted`,deliveries:i.map(e=>({to:e.id,lang:`en`,text:`${e.name}, ${r.charAt(0).toLowerCase()}${r.slice(1)}`})),total:e.pax.length}}return n.startsWith(`flight:`)?m(e,r,{kind:`flight`,id:n.slice(7)}).item:n===`assist`?m(e,r,{kind:`assist`}).item:n.startsWith(`zone:`)?m(e,r,{kind:`zone`,place:n.slice(5)}).item:null},ft=(0,P.useMemo)(()=>{let e=dt(l,D,k);return e?{n:$(e.deliveries.map(e=>Y[e.to])),rule:e.rule,all:e.audience===`all`}:null},[D,k,l,Y,ge,j,ye]),pt=()=>{let e=dt(U.current,D,k);e&&(ct(e),O(``))},mt=()=>{let e=U.current,t=De.trim();if(!t)return;let n=ke!==`speakers`,i=ke!==`devices`,a=Te===`evac`?m(e,t).item:null,s={id:++rt.current,time:``,source:`mic`,kind:`emergency`,title:`Emergency · ${i&&n?`loudspeakers + all devices`:i?`loudspeakers only`:`all devices only`}`,original:t,rule:i&&n?`emergency → loudspeakers + every device`:i?`emergency → loudspeakers`:`emergency → every device, loudspeakers silent`,audience:i?`all`:`targeted`,deliveries:n?a?.deliveries??e.pax.map(e=>({to:e.id,lang:`en`,text:t})):[],total:e.pax.length};Me(ke),we(!1),ct(s),r(),i&&o(t,`en`)},ht=()=>{r(),Se(!1)},gt=(e,t,n)=>{r(),M(e),o(t,n).then(()=>M(t=>t===e?null:t))},vt=e=>{tt.current!==e&&(tt.current=e,Xe(e),e?w(Gt(W.current)):Qe(e=>e+1),T(t=>({...t,max:e?Gt(W.current):``})),ct(p(U.current,`max`,!e)))},yt=()=>{r(),W.current=Nt,Pe(Nt);let e=c();U.current=e,it.current.reset(e),u(e),g([]),v([]),y(null),le(!1),lt.current=0,ut.current=0,M(null),Se(!1),tt.current=!1,Xe(!1),Qe(0),w(``),T({}),E.current=new Set,me(null),O(``)},wt=(e,t,n)=>{let r={...U.current,pax:U.current.pax.map(r=>r.id===e?{...r,x:t,y:n}:r)};U.current=r,u(r);let i=r.pax.find(e=>e.id===`max`),a=r.pax.find(e=>e.id===`sarah`),o=Math.hypot(i.x-a.x,i.y-a.y);!tt.current&&o>35?vt(!0):tt.current&&o<30.8&&vt(!1)},Et=h.reduce((e,t)=>e+Z(t),0),Dt=(0,P.useMemo)(()=>{let e={};return l.pax.forEach(t=>(e[t.lang]??=[]).push(t)),Object.entries(e).map(([e,t])=>[e,$(t)]).sort((e,t)=>t[1]-e[1])},[l]),Ot=$(l.pax.filter(e=>e.device===`clip`)),At=st.filter(e=>e.device===`clip`&&(e.battery??100)<Pt),Kt=l.pax.filter(e=>e.device===`clip`),qt=$(Kt.filter(e=>(e.battery??100)<Mt)),Yt=$(Kt.filter(e=>(e.battery??100)>=Mt&&(e.battery??100)<Pt)),Xt=Ot-qt-Yt,Zt=[...l.flights].filter(e=>e.status!==`Final call`).sort((e,t)=>e.boarding+e.delay-(t.boarding+t.delay))[0],Qt=K?.flight,$t=h.filter(e=>e.title.startsWith(`Name paging`)).length,en=[[`Personal announcements`,`ON`,`grn`,`${h.length} routed this session · ${Q(Et)} messages delivered`],[`Language matching`,`${Dt.length} LANGUAGES`,`grn`,Dt.slice(0,4).map(([t,n])=>`${e[t].label} ${Q(n)}`).join(` · `)],[`Name paging`,`ON`,`grn`,`Only the paged passenger hears it · ${$t} this session`],[`Family mode`,B?`ACTING`:`AUTOMATIC`,B?`amb`:`grn`,B?`Max Miller left his family’s range · child and parent are being told`:`${Q(Math.round(X*.083))} family profiles linked · ${Ze} handled automatically`],[`Own earbuds or Aside clip`,At.length?`${At.length} LOW`:`ON`,At.length?`amb`:`grn`,`${Q(Ot)} Aside clips · ${Q(X-Ot)} own earbuds`],[`Emergency override`,N?`ACTIVE`:`STANDBY`,N?`red`:`amb`,N?je===`both`?`All devices and all loudspeakers`:je===`speakers`?`Loudspeakers only`:`All devices only`:`Loudspeakers stay silent until an emergency`]],tn=(0,P.useMemo)(()=>l.pax.filter(e=>e.role===`child`&&e.guardian).map(e=>{let t=l.pax.find(t=>t.id===e.guardian);return{child:e,guardian:t,m:Math.round(Math.hypot(e.x-t.x,e.y-t.y)*re)}}).filter(e=>e.m>35*re),[l]),nn=Object.fromEntries(tn.map(e=>[e.child.id,e])),rn=(0,P.useMemo)(()=>{let t=l.pax,n=[...new Set(t.map(e=>e.family).filter(Boolean))];return[{id:`child`,label:`Child alert`,groups:tn.map(e=>({id:`child:${e.child.id}`,label:`${e.child.name} ${e.child.surname} (${e.child.age})`,warn:`too far away · ${e.m} m`,members:[e.child,e.guardian]}))},{id:`flights`,label:`Flights`,groups:l.flights.map(e=>({id:`flight:${e.id}`,label:`${e.code} → ${e.city} · ${e.gate}`,members:t.filter(t=>t.flight===e.id)}))},{id:`families`,label:`Families`,groups:n.map(e=>({id:`family:${e}`,label:e,members:t.filter(t=>t.family===e),alert:B&&e===`Miller family`}))},{id:`care`,label:`Children & assistance`,groups:[{id:`care:children`,label:`Children travelling`,members:t.filter(e=>e.role===`child`)},{id:`care:assist`,label:`Assistance needed`,members:t.filter(e=>e.needs)}]},{id:`devices`,label:`Connected via`,groups:[{id:`dev:clip`,label:`Aside clip`,members:t.filter(e=>e.device===`clip`)},{id:`dev:own`,label:`Own earbuds`,members:t.filter(e=>e.device===`own`)},{id:`dev:low`,label:`Clips under ${Pt} %`,members:t.filter(e=>e.device===`clip`&&!e.crowd&&(e.battery??100)<Pt),alert:At.length>0}]},{id:`languages`,label:`Language`,groups:Dt.map(([n])=>({id:`lang:${n}`,label:e[n].label,members:t.filter(e=>e.lang===n)}))}]},[l,B,Dt,At.length,tn]),an=rn.flatMap(e=>e.groups).find(e=>e.id===V),on=an?an.members.filter(e=>!e.crowd):[],sn=e=>$(l.pax.filter(t=>t.flight===e)),cn=e=>new Set(l.pax.filter(t=>t.flight===e).map(e=>e.lang)).size,ln=e=>e===`Delayed`?`warn`:e===`Final call`?`crit`:e===`Boarding`?`ok`:`idle`,un=e=>{_e(e),ve(``),be(``),A(`group`),n(`announce`)},dn=t=>{if(!t)return(0,G.jsx)(`p`,{className:`ax-empty`,children:`No announcement yet. Events from the flight database are routed the moment they arrive.`});let n=[...new Set(t.deliveries.map(e=>e.lang))],r=n.map(e=>t.deliveries.filter(t=>t.lang===e).sort((e,t)=>Number(!!Y[e.to]?.crowd)-Number(!!Y[t.to]?.crowd))[0]);return(0,G.jsxs)(`div`,{className:`ax-latest`,children:[(0,G.jsxs)(`div`,{className:`ax-latest-h`,children:[(0,G.jsx)(`span`,{className:`ax-tag t-${zt(t)}`,children:Rt[zt(t)]}),(0,G.jsxs)(`span`,{className:`ax-dim`,children:[t.time,` · `,Bt[t.source]]})]}),(0,G.jsx)(`h3`,{children:t.title.split(` · `).slice(1).join(` · `)||t.title}),(0,G.jsx)(`p`,{className:t.kind===`emergency`?`ax-crit`:`ax-struck`,children:t.original}),(0,G.jsxs)(`dl`,{className:`ax-kv`,children:[(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`dt`,{children:`Reached`}),(0,G.jsxs)(`dd`,{children:[(0,G.jsx)(`b`,{children:Q(Z(t))}),` passengers`]})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`dt`,{children:`Languages`}),(0,G.jsxs)(`dd`,{children:[(0,G.jsx)(`b`,{children:n.length}),` `,n.map(t=>e[t].native).join(` · `)]})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`dt`,{children:`Loudspeakers`}),(0,G.jsx)(`dd`,{className:t.audience===`all`?`ax-crit`:``,children:t.audience===`all`?`On`:`Silent`})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`dt`,{children:`Rule`}),(0,G.jsx)(`dd`,{className:`ax-dim`,children:t.rule})]})]}),r.length>0&&(0,G.jsxs)(`div`,{className:`ax-samples`,children:[(0,G.jsx)(`span`,{children:`Listen`}),r.map(t=>(0,G.jsxs)(`button`,{className:`ax-hearas ${xe===t.to?`is-live`:``}`,onClick:()=>gt(t.to,t.text,t.lang),title:t.text,children:[(0,G.jsx)(Jt,{n:`play`}),` `,e[t.lang].native]},t.lang))]})]},t.id)},fn=dn(K),pn=e=>zt(e)===`emergency`?`emergency`:e.source===`proximity`?`family`:e.source===`aodb`?`aodb`:e.source===`mic`?`mic`:`other`,mn=fe.trim().toLowerCase(),hn=h.filter(e=>(ue===`all`||pn(e)===ue)&&(!de||e.flight===de||e.deliveries.some(t=>Y[t.to]?.flight===de&&e.source===`mic`))&&(!mn||`${e.title} ${e.original}`.toLowerCase().includes(mn))),gn=h.find(e=>e.id===S)??hn[0],_n=(0,G.jsxs)(`div`,{className:`ax-form`,children:[(0,G.jsxs)(`div`,{className:`ax-seg`,children:[(0,G.jsx)(`button`,{className:k===`speaker`?`is-on`:``,onClick:()=>A(`speaker`),children:`Loudspeakers`}),(0,G.jsx)(`button`,{className:k===`speaker`?``:`is-on`,onClick:()=>k===`speaker`&&A(`group`),children:`Aside group`})]}),k===`speaker`?(0,G.jsx)(`p`,{className:`ax-note`,children:`Classic PA. Every loudspeaker and every Aside device.`}):(0,G.jsxs)(`div`,{className:`ax-fields`,children:[(0,G.jsxs)(`label`,{children:[(0,G.jsx)(`span`,{children:`Flight`}),(0,G.jsxs)(`select`,{value:ge,onChange:e=>(_e(e.target.value),A(`group`)),children:[(0,G.jsx)(`option`,{value:``,children:`Any`}),l.flights.map(e=>(0,G.jsxs)(`option`,{value:e.id,children:[e.code,` `,e.city,` · `,e.gate]},e.id))]})]}),(0,G.jsxs)(`label`,{children:[(0,G.jsx)(`span`,{children:`Area`}),(0,G.jsxs)(`select`,{value:j,onChange:e=>(ve(e.target.value),A(`group`)),children:[(0,G.jsx)(`option`,{value:``,children:`Anywhere`}),te.map(e=>(0,G.jsx)(`option`,{value:e.name,children:e.name},e.name))]})]}),(0,G.jsxs)(`label`,{children:[(0,G.jsx)(`span`,{children:`Group`}),(0,G.jsxs)(`select`,{value:ye,onChange:e=>(be(e.target.value),A(`group`)),children:[(0,G.jsx)(`option`,{value:``,children:`All passengers`}),Object.entries(Ft).map(([e,t])=>(0,G.jsx)(`option`,{value:e,children:t},e))]})]}),(0,G.jsxs)(`label`,{children:[(0,G.jsx)(`span`,{children:`Page`}),(0,G.jsxs)(`select`,{value:k.startsWith(`pax:`)?k:``,onChange:e=>A(e.target.value||`group`),children:[(0,G.jsx)(`option`,{value:``,children:`Nobody (use filters)`}),st.map(e=>(0,G.jsxs)(`option`,{value:`pax:${e.id}`,children:[e.name,` `,e.surname,` · `,e.flight]},e.id))]})]})]}),(0,G.jsx)(`textarea`,{value:D,onChange:e=>O(e.target.value),onKeyDown:e=>{e.key===`Enter`&&!e.shiftKey&&(e.preventDefault(),pt())},placeholder:k.startsWith(`pax:`)?`Leave empty to send the standard gate page`:`Announcement text`,rows:3}),(0,G.jsxs)(`div`,{className:`ax-send`,children:[(0,G.jsx)(`span`,{className:ft?.all?`ax-crit`:``,children:ft?(0,G.jsxs)(G.Fragment,{children:[(0,G.jsx)(`b`,{children:Q(ft.n)}),` of `,Q(X),` · `,ft.rule]}):(0,G.jsx)(`span`,{className:`ax-dim`,children:`Recipients appear as you type`})}),(0,G.jsx)(`button`,{className:`ax-btn is-primary`,onClick:pt,disabled:!ft,children:`Send`})]})]}),vn=(0,G.jsx)(`ul`,{className:`ax-svc`,children:en.map(([e,t,n,r])=>(0,G.jsxs)(`li`,{children:[(0,G.jsx)(`i`,{className:`ax-led l-${n}`}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`b`,{children:e}),(0,G.jsx)(`span`,{children:r})]}),e===`Family mode`?(0,G.jsx)(`button`,{className:`ax-btn is-small`,onClick:()=>{let e=U.current.pax.find(e=>e.id===`sarah`);if(B)wt(`max`,e.x+12,e.y+10);else{let t=d(e.x-160,e.y+30);wt(`max`,t.x,t.y)}},title:`Simulates Max walking away from / back to his mum`,children:B?`Reset`:`Test`}):(0,G.jsx)(`em`,{className:`c-${n}`,children:t})]},e))}),yn=(0,G.jsxs)(`section`,{className:`ax-map`,children:[N&&(0,G.jsxs)(`div`,{className:`ax-alert is-pa`,children:[(0,G.jsx)(Jt,{n:`alert`}),(0,G.jsxs)(`span`,{children:[(0,G.jsx)(`b`,{children:`Emergency`}),je===`both`?`All loudspeakers and every Aside device active, in each passenger’s language.`:je===`speakers`?`Loudspeakers active. Aside devices are not used.`:`Every Aside device active, in each passenger’s language. Loudspeakers stay silent.`]}),(0,G.jsx)(`button`,{className:`ax-alert-end`,onClick:ht,children:`End emergency`})]}),(0,G.jsxs)(`div`,{className:`ax-map-bar`,children:[(0,G.jsx)(`span`,{children:`Terminal 1 · connected passengers`}),(0,G.jsx)(`span`,{className:`ax-dim`,children:J.size&&K?`${Q(Z(K))} just informed`:`live`}),(0,G.jsxs)(`span`,{className:`ax-map-tools`,children:[(0,G.jsx)(`button`,{className:Fe?`is-on`:``,onClick:()=>Ie(e=>!e),children:`Density`}),(0,G.jsx)(`button`,{onClick:()=>He(e=>e+1),title:`Reset zoom`,children:`Reset view`}),!ze&&(0,G.jsx)(`button`,{onClick:()=>Be(!0),title:`Show departures and flight database`,children:`Show tables`}),(0,G.jsx)(`button`,{className:`ax-map-x`,onClick:()=>{t===`pax`?R(!1):(Re(!1),Be(!0))},title:`Hide map`,"aria-label":`Hide map`,children:`×`})]})]}),(0,G.jsx)(`div`,{className:`ax-stage`,tabIndex:-1,onPointerEnter:e=>e.currentTarget.focus({preventScroll:!0}),children:(0,G.jsx)(_t,{world:l,crowd:it.current,hit:J,density:Fe,listen:``,alertId:tn.map(e=>e.child.id),activeFlight:Qt,onMove:wt,viewKey:Ve})}),(0,G.jsxs)(`div`,{className:`ax-legend`,children:[(0,G.jsxs)(`span`,{children:[(0,G.jsx)(`i`,{className:`lg-named`}),` Passenger`]}),(0,G.jsxs)(`span`,{children:[(0,G.jsx)(`i`,{className:`lg-hit`}),` Just informed`]}),(0,G.jsxs)(`span`,{children:[(0,G.jsx)(`i`,{className:`lg-alert`}),` Family alert`]})]})]}),bn=(0,G.jsxs)(`section`,{className:`ax-ann ax-pax`,children:[(0,G.jsxs)(`div`,{className:`ax-ann-top`,children:[(0,G.jsx)(`b`,{children:`Passengers`}),(0,G.jsxs)(`span`,{className:`ax-dim`,children:[Q(X),` connected`]}),(0,G.jsx)(`span`,{className:`ax-ann-toggles`,children:[[`Groups`,Je,I],[`Map`,L,R],[`Tables`,ze,Be]].map(([e,t,n])=>(0,G.jsx)(`button`,{className:t?`is-on`:``,onClick:()=>n(e=>!e),children:e},e))})]}),(0,G.jsxs)(`div`,{className:`ax-ann-body`,style:{gridTemplateColumns:[Je&&`minmax(0, 1fr)`,L&&`minmax(0, 1fr)`].filter(Boolean).join(` `)||`1fr`},children:[!Je&&!L&&(0,G.jsx)(`p`,{className:`ax-empty`,children:`All panels are closed. Open one above.`}),Je&&(0,G.jsx)(`div`,{className:`ax-pax-cards`,children:rn.map(e=>(0,G.jsxs)(`div`,{className:`ax-pax-card`,children:[(0,G.jsxs)(`div`,{className:`ax-panel-h`,children:[e.label,(0,G.jsx)(`em`,{children:e.id===`child`?e.groups.length?`${e.groups.length} too far away`:`none`:`${e.groups.length} groups`})]}),e.id===`child`&&!e.groups.length&&(0,G.jsx)(`p`,{className:`ax-empty`,children:`Every child is within range of their family.`}),(0,G.jsx)(`ul`,{className:`ax-tree`,children:e.groups.map(e=>(0,G.jsx)(`li`,{children:(0,G.jsxs)(`button`,{className:`${V===e.id?`is-sel`:``} ${e.alert?`is-alert`:``}`,onClick:()=>{H(e.id),s(`group`),Be(!0)},children:[(0,G.jsxs)(`span`,{children:[e.label,e.warn&&(0,G.jsxs)(`b`,{className:`ax-warnline`,children:[` · `,e.warn]})]}),(0,G.jsx)(`em`,{children:Q($(e.members))})]})},e.id))})]},e.id))}),L&&(0,G.jsx)(`div`,{className:`ax-pax-map`,children:yn})]})]});return(0,G.jsxs)(`div`,{className:`ax`,children:[(0,G.jsxs)(`header`,{className:`ax-title`,children:[(0,G.jsxs)(`span`,{className:`ax-brand`,children:[(0,G.jsx)(`i`,{}),`Aside`]}),(0,G.jsx)(`span`,{className:`ax-crumb`,children:`NVA Nova International`}),(0,G.jsx)(`span`,{className:`ax-crumb`,children:`Terminal 1`}),(0,G.jsx)(`span`,{className:`ax-crumb is-cur`,children:`Airside departures`}),(0,G.jsxs)(`span`,{className:`ax-title-r`,children:[(0,G.jsxs)(`span`,{className:`ax-conn ${z?``:`is-off`}`,children:[(0,G.jsx)(`i`,{}),` Flight database `,z?`live`:`paused`]}),(0,G.jsx)(`span`,{className:`ax-clock`,children:Gt(Ne)})]})]}),(0,G.jsxs)(`nav`,{className:`ax-tools`,children:[Vt.map(([e,r,i],a)=>(0,G.jsxs)(`button`,{className:`ax-tool ${t===e?`is-on`:``}`,onClick:()=>n(e),title:`${r} (${a+1})`,children:[(0,G.jsx)(Jt,{n:i}),(0,G.jsx)(`span`,{children:r}),e===`pax`&&B&&(0,G.jsx)(`i`,{className:`ax-badge`})]},e)),(0,G.jsx)(`span`,{className:`ax-sep`}),(0,G.jsxs)(`button`,{className:`ax-tool ${z?`is-act`:``}`,onClick:()=>Ye(e=>!e),children:[(0,G.jsx)(Jt,{n:z?`pause`:`play`}),(0,G.jsx)(`span`,{children:z?`Pause feed`:`Resume feed`})]}),(0,G.jsxs)(`div`,{className:`ax-read`,children:[(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`span`,{children:`On Aside`}),(0,G.jsxs)(`b`,{children:[Q(X),(0,G.jsxs)(`em`,{children:[`/ `,Q(jt)]})]})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`span`,{children:`Next boarding`}),(0,G.jsx)(`b`,{children:Zt?`${Zt.code} ${Wt(Zt.boarding+Zt.delay)}`:`—`})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`span`,{children:`Loudspeakers`}),(0,G.jsx)(`b`,{className:N&&je!==`devices`?`ax-crit`:``,children:N&&je!==`devices`?`ON`:`Silent`})]}),(0,G.jsxs)(`div`,{className:`ax-dev`,children:[(0,G.jsx)(`span`,{children:`Clips · own earbuds`}),(0,G.jsxs)(`b`,{children:[(0,G.jsx)(`i`,{className:`d-ok`}),Q(Xt),(0,G.jsx)(`i`,{className:`d-low`}),Q(Yt),(0,G.jsx)(`i`,{className:`d-off`}),Q(qt),(0,G.jsx)(`i`,{className:`d-own`}),Q(X-Ot)]})]})]}),(0,G.jsxs)(`button`,{className:`ax-tool is-crit`,onClick:()=>we(!0),children:[(0,G.jsx)(Jt,{n:`alert`}),(0,G.jsx)(`span`,{children:`Emergency`})]}),(0,G.jsxs)(`button`,{className:`ax-tool`,onClick:yt,children:[(0,G.jsx)(Jt,{n:`reset`}),(0,G.jsx)(`span`,{children:`Reset`})]})]}),(0,G.jsxs)(`div`,{className:`ax-work ${t===`ops`&&!Le?`no-map`:``} ${ze?``:`no-dock`} ${t===`ops`?``:`is-ann`}`,children:[t===`announce`?(0,G.jsxs)(`section`,{className:`ax-ann`,children:[(0,G.jsxs)(`div`,{className:`ax-ann-top`,children:[(0,G.jsx)(`b`,{children:`Announcements`}),(0,G.jsx)(`span`,{className:`ax-ann-toggles`,children:[[`Log`,F,Ue],[`Details`,We,Ge],[`Manual announcement`,Ke,qe],[`Tables`,ze,Be]].map(([e,t,n])=>(0,G.jsx)(`button`,{className:t?`is-on`:``,onClick:()=>n(e=>!e),children:e},e))})]}),(0,G.jsxs)(`div`,{className:`ax-ann-body`,style:{gridTemplateColumns:[F&&`minmax(0, 1fr)`,We&&(F?`340px`:`minmax(0, 1fr)`),Ke&&(F||We?`380px`:`minmax(0, 1fr)`)].filter(Boolean).join(` `)||`1fr`},children:[!F&&!We&&!Ke&&(0,G.jsx)(`p`,{className:`ax-empty`,children:`All panels are closed. Open one above.`}),F&&(0,G.jsxs)(`div`,{className:`ax-ann-list`,children:[(0,G.jsxs)(`div`,{className:`ax-ann-bar`,children:[(0,G.jsx)(`div`,{className:`ax-seg`,children:[[`all`,`All`],[`aodb`,`Flight database`],[`mic`,`Manual`],[`family`,`Child alert`],[`emergency`,`Emergency`]].map(([e,t])=>(0,G.jsxs)(`button`,{className:ue===e?`is-on`:``,onClick:()=>b(e),children:[t,(0,G.jsx)(`em`,{children:h.filter(t=>e===`all`||pn(t)===e).length})]},e))}),(0,G.jsxs)(`select`,{value:de,onChange:e=>x(e.target.value),children:[(0,G.jsx)(`option`,{value:``,children:`All flights`}),l.flights.map(e=>(0,G.jsxs)(`option`,{value:e.id,children:[e.code,` → `,e.city]},e.id))]}),(0,G.jsx)(`input`,{placeholder:`Search announcements`,value:fe,onChange:e=>pe(e.target.value)}),(0,G.jsx)(`button`,{className:`ax-panel-x`,onClick:()=>Ue(!1),title:`Close log`,"aria-label":`Close log`,children:`×`})]}),(0,G.jsx)(`div`,{className:`ax-ann-scroll`,children:hn.length?(0,G.jsxs)(`table`,{className:`ax-grid`,children:[(0,G.jsx)(`thead`,{children:(0,G.jsxs)(`tr`,{children:[(0,G.jsx)(`th`,{children:`Time`}),(0,G.jsx)(`th`,{children:`Type`}),(0,G.jsx)(`th`,{children:`Announcement`}),(0,G.jsx)(`th`,{children:`Source`}),(0,G.jsx)(`th`,{className:`r`,children:`Reached`}),(0,G.jsx)(`th`,{children:`Speakers`})]})}),(0,G.jsx)(`tbody`,{children:hn.map(e=>(0,G.jsxs)(`tr`,{className:gn?.id===e.id?`is-sel`:``,onClick:()=>me(e.id),children:[(0,G.jsx)(`td`,{className:`ax-dim`,children:e.time}),(0,G.jsx)(`td`,{children:(0,G.jsx)(`span`,{className:`ax-tag t-${zt(e)}`,children:Rt[zt(e)]})}),(0,G.jsx)(`td`,{className:`ax-wide`,children:e.title}),(0,G.jsx)(`td`,{className:`ax-dim`,children:Bt[e.source]}),(0,G.jsx)(`td`,{className:`r`,children:Q(Z(e))}),(0,G.jsx)(`td`,{className:e.audience===`all`?`ax-crit`:`ax-dim`,children:e.audience===`all`?`On`:`Silent`})]},e.id))})]}):(0,G.jsx)(`p`,{className:`ax-empty`,children:h.length?`No announcement matches these filters.`:`Nothing announced yet.`})})]}),We&&(0,G.jsxs)(`div`,{className:`ax-ann-detail`,children:[(0,G.jsxs)(`div`,{className:`ax-panel-h`,children:[`Details`,(0,G.jsx)(`button`,{className:`ax-panel-x`,onClick:()=>Ge(!1),title:`Close details`,"aria-label":`Close details`,children:`×`})]}),gn?dn(gn):(0,G.jsx)(`p`,{className:`ax-empty`,children:`Select an announcement to see who received it.`})]}),Ke&&(0,G.jsxs)(`div`,{className:`ax-ann-cmp`,children:[(0,G.jsxs)(`div`,{className:`ax-panel-h`,children:[`Manual announcement`,(0,G.jsx)(`em`,{children:`flight events are automatic`}),(0,G.jsx)(`button`,{className:`ax-panel-x`,onClick:()=>qe(!1),title:`Close manual announcement`,"aria-label":`Close manual announcement`,children:`×`})]}),(0,G.jsx)(`div`,{className:`ax-ann-cmp-b`,children:_n})]})]})]}):t===`pax`?bn:Le?yn:null,t===`ops`&&(0,G.jsx)(`aside`,{className:`ax-insp`,children:t===`ops`&&(0,G.jsxs)(G.Fragment,{children:[(0,G.jsxs)(`details`,{open:!0,children:[(0,G.jsxs)(`summary`,{children:[`Latest announcement`,(0,G.jsx)(`em`,{children:h.length?`${h.length} this session`:``})]}),fn]}),(0,G.jsxs)(`details`,{open:!0,className:`ax-grow`,children:[(0,G.jsx)(`summary`,{children:`Services`}),vn]})]})}),ze&&(0,G.jsxs)(`section`,{className:`ax-dock`,children:[(0,G.jsxs)(`div`,{className:`ax-dock-tabs`,children:[t===`ops`&&!Le&&(0,G.jsx)(`button`,{className:`ax-showmap`,onClick:()=>Re(!0),children:`Show map`}),Ht.map(([e,t])=>(0,G.jsxs)(`button`,{className:a===e?`is-on`:``,onClick:()=>s(e),children:[e===`group`&&an?`Group · ${an.label}`:t,e===`aodb`&&_.length>0&&(0,G.jsx)(`em`,{children:_.length})]},e)),(t!==`ops`||Le)&&(0,G.jsx)(`button`,{className:`ax-panel-x ax-dock-x`,onClick:()=>Be(!1),title:`Hide tables`,"aria-label":`Hide tables`,children:`×`})]}),(0,G.jsxs)(`div`,{className:`ax-dock-b`,children:[a===`flights`&&(0,G.jsxs)(`table`,{className:`ax-grid`,children:[(0,G.jsx)(`thead`,{children:(0,G.jsxs)(`tr`,{children:[(0,G.jsx)(`th`,{children:`Flight`}),(0,G.jsx)(`th`,{children:`Destination`}),(0,G.jsx)(`th`,{children:`Gate`}),(0,G.jsx)(`th`,{className:`r`,children:`Boarding`}),(0,G.jsx)(`th`,{className:`r`,children:`Estimated`}),(0,G.jsx)(`th`,{children:`Status`}),(0,G.jsx)(`th`,{className:`r`,children:`On Aside`}),(0,G.jsx)(`th`,{className:`r`,children:`Languages`}),(0,G.jsx)(`th`,{})]})}),(0,G.jsx)(`tbody`,{children:l.flights.map(e=>(0,G.jsxs)(`tr`,{className:e.id===Qt?`is-sel`:``,children:[(0,G.jsx)(`td`,{children:(0,G.jsx)(`b`,{children:e.code})}),(0,G.jsx)(`td`,{children:e.city}),(0,G.jsx)(`td`,{children:e.gate}),(0,G.jsx)(`td`,{className:`r`,children:Wt(e.boarding)}),(0,G.jsx)(`td`,{className:`r ${e.delay?`ax-warn`:`ax-dim`}`,children:e.delay?`${Wt(e.boarding+e.delay)} +${e.delay}`:Wt(e.boarding)}),(0,G.jsx)(`td`,{children:(0,G.jsx)(`span`,{className:`ax-st s-${ln(e.status)}`,children:e.status})}),(0,G.jsx)(`td`,{className:`r`,children:Q(sn(e.id))}),(0,G.jsx)(`td`,{className:`r`,children:cn(e.id)}),(0,G.jsx)(`td`,{className:`r`,children:(0,G.jsx)(`button`,{className:`ax-link`,onClick:()=>un(e.id),children:`Announce`})})]},e.id))})]}),a===`aodb`&&(0,G.jsxs)(`div`,{className:`ax-db`,children:[(0,G.jsxs)(`div`,{className:`ax-db-col`,children:[(0,G.jsxs)(`div`,{className:`ax-db-h`,children:[`Flight legs · NVA departures 12 DEC`,(0,G.jsx)(`em`,{children:`simulated AODB · AIDX-style feed`})]}),(0,G.jsxs)(`table`,{className:`ax-grid`,children:[(0,G.jsx)(`thead`,{children:(0,G.jsxs)(`tr`,{children:[(0,G.jsx)(`th`,{children:`Flight`}),(0,G.jsx)(`th`,{children:`To`}),(0,G.jsx)(`th`,{children:`A/C`}),(0,G.jsx)(`th`,{children:`Reg`}),(0,G.jsx)(`th`,{children:`Stand`}),(0,G.jsx)(`th`,{children:`Gate`}),(0,G.jsx)(`th`,{className:`r`,children:`STD`}),(0,G.jsx)(`th`,{className:`r`,children:`ETD`}),(0,G.jsx)(`th`,{children:`Sts`}),(0,G.jsx)(`th`,{className:`r`,children:`Booked`})]})}),(0,G.jsx)(`tbody`,{children:l.flights.map(e=>{let t=bt[e.id];return(0,G.jsxs)(`tr`,{className:e.id===Qt?`is-sel`:``,children:[(0,G.jsx)(`td`,{children:(0,G.jsx)(`b`,{children:e.code})}),(0,G.jsx)(`td`,{children:t?.dest}),(0,G.jsx)(`td`,{className:`ax-dim`,children:t?.type}),(0,G.jsx)(`td`,{className:`ax-dim`,children:t?.reg}),(0,G.jsx)(`td`,{className:`ax-dim`,children:t?.stand}),(0,G.jsx)(`td`,{children:e.gate}),(0,G.jsx)(`td`,{className:`r`,children:Wt(xt(e))}),(0,G.jsx)(`td`,{className:`r ${e.delay?`ax-warn`:`ax-dim`}`,children:Wt(St(e))}),(0,G.jsx)(`td`,{children:(0,G.jsx)(`span`,{className:`ax-st s-${ln(e.status)}`,children:Ct[e.status]})}),(0,G.jsxs)(`td`,{className:`r`,children:[t?.booked,(0,G.jsxs)(`span`,{className:`ax-dim`,children:[`/`,t?.seats]})]})]},e.id)})})]})]}),(0,G.jsxs)(`div`,{className:`ax-db-col`,children:[(0,G.jsxs)(`div`,{className:`ax-db-h`,children:[`FlightLegNotifRQ stream`,(0,G.jsx)(`em`,{children:ce?`end of scripted day · Reset to replay`:z?`subscribed`:`paused`})]}),_.length?(0,G.jsx)(`ul`,{className:`ax-db-msgs`,children:_.map(e=>(0,G.jsxs)(`li`,{className:(se??_[0].seq)===e.seq?`is-on`:``,onClick:()=>y(e.seq),children:[(0,G.jsx)(`span`,{className:`ax-dim`,children:e.time}),(0,G.jsx)(`b`,{children:e.code}),(0,G.jsx)(`span`,{children:e.changes.map(e=>`${e.field} ${e.from}→${e.to}`).join(` · `)||e.event})]},e.seq))}):(0,G.jsx)(`p`,{className:`ax-empty`,children:`Waiting for the first message from the AODB…`})]}),(0,G.jsxs)(`div`,{className:`ax-db-col`,children:[(0,G.jsxs)(`div`,{className:`ax-db-h`,children:[`Message`,(0,G.jsx)(`em`,{children:(_.find(e=>e.seq===se)??_[0])?.txn??``})]}),(0,G.jsx)(`pre`,{className:`ax-db-xml`,children:(_.find(e=>e.seq===se)??_[0])?.xml??``})]})]}),a===`group`&&(0,G.jsxs)(`table`,{className:`ax-grid`,children:[(0,G.jsx)(`thead`,{children:(0,G.jsxs)(`tr`,{children:[(0,G.jsx)(`th`,{children:`Name`}),(0,G.jsx)(`th`,{className:`r`,children:`Age`}),(0,G.jsx)(`th`,{children:`Flight`}),(0,G.jsx)(`th`,{children:`Gate`}),(0,G.jsx)(`th`,{children:`Language`}),(0,G.jsx)(`th`,{children:`Device`}),(0,G.jsx)(`th`,{children:`Note`})]})}),(0,G.jsxs)(`tbody`,{children:[on.map(t=>{let n=l.flights.find(e=>e.id===t.flight),r=t.device===`clip`&&(t.battery??100)<Pt,i=nn[t.id];return(0,G.jsxs)(`tr`,{className:i?`is-alert`:``,children:[(0,G.jsx)(`td`,{children:(0,G.jsxs)(`b`,{children:[t.name,` `,t.surname]})}),(0,G.jsx)(`td`,{className:`r`,children:t.age}),(0,G.jsx)(`td`,{children:n?.code}),(0,G.jsx)(`td`,{children:n?.gate}),(0,G.jsx)(`td`,{children:e[t.lang].label}),(0,G.jsx)(`td`,{className:r?`ax-warn`:``,children:t.device===`clip`?`Clip ${t.battery??`–`} %`:`Own earbuds`}),(0,G.jsx)(`td`,{className:i?`ax-crit`:`ax-warn`,children:i?`Too far away · ${i.m} m from ${i.guardian.name}${he[t.id]?` · since ${he[t.id].slice(0,5)}`:``}`:t.needs??(t.role===`child`?`Child`:``)})]},t.id)}),an&&an.members.length>on.length&&(0,G.jsx)(`tr`,{className:`ax-more`,children:(0,G.jsxs)(`td`,{colSpan:7,children:[`+ `,Q($(an.members)-on.length),` further connected travellers in this group`]})})]})]})]})]})]}),Ce&&(0,G.jsx)(`div`,{className:`ax-modal`,onClick:()=>we(!1),children:(0,G.jsxs)(`div`,{className:`ax-em`,onClick:e=>e.stopPropagation(),role:`dialog`,"aria-label":`Emergency announcement`,children:[(0,G.jsxs)(`header`,{children:[(0,G.jsx)(Jt,{n:`alert`}),(0,G.jsx)(`b`,{children:`Emergency announcement`}),(0,G.jsx)(`button`,{className:`ax-x`,onClick:()=>we(!1),"aria-label":`Close`,children:`×`})]}),(0,G.jsx)(`label`,{children:`Message`}),(0,G.jsx)(`div`,{className:`ax-em-presets`,children:Lt.map(e=>(0,G.jsx)(`button`,{className:Te===e.id?`is-on`:``,onClick:()=>{Ee(e.id),Oe(e.text)},children:e.label},e.id))}),(0,G.jsx)(`textarea`,{value:De,onChange:e=>Oe(e.target.value),rows:3,placeholder:`Type the emergency message`}),(0,G.jsx)(`label`,{children:`Play on`}),(0,G.jsx)(`div`,{className:`ax-em-out`,children:[[`both`,`Loudspeakers + all devices`,`every loudspeaker and ${Q(X)} Aside devices`],[`speakers`,`Loudspeakers only`,`classic PA, everyone in the terminal`],[`devices`,`All devices only`,`${Q(X)} Aside devices, loudspeakers stay silent`]].map(([e,t,n])=>(0,G.jsxs)(`button`,{className:ke===e?`is-on`:``,onClick:()=>Ae(e),children:[(0,G.jsx)(`b`,{children:t}),(0,G.jsx)(`span`,{children:n})]},e))}),(0,G.jsx)(`p`,{className:`ax-em-note`,children:ke===`speakers`?`Played as typed, in English.`:Te===`evac`?`Devices hear the approved evacuation text in each passenger’s own language.`:`Devices hear the text as typed.`}),(0,G.jsxs)(`footer`,{children:[(0,G.jsx)(`button`,{className:`ax-btn`,onClick:()=>we(!1),children:`Cancel`}),(0,G.jsx)(`button`,{className:`ax-btn is-crit`,disabled:!De.trim(),onClick:mt,children:`Play emergency announcement`})]})]})}),(0,G.jsxs)(`footer`,{className:`ax-status`,children:[(0,G.jsx)(`span`,{children:`Simulated data`}),(0,G.jsxs)(`span`,{children:[Q(h.length),` announcements routed · `,Q(Et),` personal messages`]}),(0,G.jsx)(`span`,{className:`ax-status-r`,children:(0,G.jsxs)(`span`,{children:[`Local `,Gt(Ne)]})})]})]})}var qt={ops:`M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z`,announce:`M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11`,pax:`M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6`,play:`M7 5l12 7-12 7z`,pause:`M7 5h3v14H7zM14 5h3v14h-3z`,sound:`M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6`,mute:`M4 10v4h3l5 4V6L7 10H4zM16 9l5 6M21 9l-5 6`,alert:`M12 3l10 18H2zM12 10v5M12 18v.5`,reset:`M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5`};function Jt({n:e}){return(0,G.jsx)(`svg`,{viewBox:`0 0 24 24`,width:`16`,height:`16`,fill:`none`,stroke:`currentColor`,strokeWidth:`1.6`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":!0,children:(0,G.jsx)(`path`,{d:qt[e]})})}(0,Te.createRoot)(document.getElementById(`root`)).render((0,G.jsx)(Kt,{}));