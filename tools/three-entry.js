// The parts of Three.js the game uses; `node tools/vendor-three.mjs` turns this into vendor/three.min.js.
export { WebGLRenderer, Scene, PerspectiveCamera, Fog, FogExp2, Mesh, Group, Object3D, InstancedMesh, InstancedBufferAttribute, InstancedBufferGeometry, NoColorSpace,
  PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, IcosahedronGeometry, DodecahedronGeometry, TorusGeometry, CapsuleGeometry, LatheGeometry, TubeGeometry, CircleGeometry, RingGeometry, BufferGeometry, BufferAttribute,
  CatmullRomCurve3, QuadraticBezierCurve3,
  MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, PointsMaterial, Points, LineBasicMaterial, LineDashedMaterial, Line,
  AmbientLight, HemisphereLight, DirectionalLight, PointLight,
  CanvasTexture, Texture, RepeatWrapping, ClampToEdgeWrapping, SRGBColorSpace, LinearFilter, NearestFilter,
  Color, Vector2, Vector3, Quaternion, Euler, Matrix4, MathUtils, Raycaster, Plane, DynamicDrawUsage, UniformsLib, UniformsUtils,
  ShaderChunk, CustomToneMapping, AdditiveBlending, NormalBlending, DoubleSide, FrontSide, BackSide, ACESFilmicToneMapping, PCFShadowMap } from 'three';
export { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
