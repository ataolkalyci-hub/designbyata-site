import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { level, perimeter, bays } from "../../assets/js/profile.js";
import * as T from "three";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const lod of ["shell", "trim"]) {
  const d = new Document(),
    scene = d.createScene(),
    b = d.createBuffer();
  function mesh(name, cb) {
    const p = [],
      uv = [],
      idx = [];
    function quad(a, b, c, d, U = 0, V = 0, w = 1, h = 1) {
      let i = p.length / 3;
      p.push(...a, ...b, ...c, ...d);
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      uv.push(U, V, U, V + h, U + w, V + h, U + w, V);
    }
    cb(quad);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const attr = (arr, type) => d.createAccessor().setBuffer(b).setType(type).setArray(arr);
    const prim = d
      .createPrimitive()
      .setAttribute("POSITION", attr(new Float32Array(p), "VEC3"))
      .setAttribute("NORMAL", attr(g.attributes.normal.array, "VEC3"))
      .setAttribute("TEXCOORD_0", attr(new Float32Array(uv), "VEC2"))
      .setIndices(attr(new Uint32Array(idx), "SCALAR"));
    scene.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(prim)));
  }
  function ring(name, start, end, segments, profile) {
    mesh(name, (quad) => {
      for (let i = start; i <= end; i++)
        for (let j = 0; j < bays; j += segments) {
          function point(k, [o, y]) {
            let p = perimeter(i, k, o);
            p[1] += y;
            return p;
          }
          for (let k = 1; k < profile.length; k++) {
            const a = profile[k - 1],
              b = profile[k];
            quad(point(j, a), point(j, b), point(j + segments, b), point(j + segments, a), j, i, segments, 1);
          }
        }
    });
  }
  if (lod === "shell") {
    ring("porcelain", 0, 66, 1, [
      [0, -0.37],
      [1.65, -0.28],
      [1.95, -0.13],
      [1.95, 0.12],
      [1.78, 0.19],
      [-0.7, 0.19],
    ]);
    ring("shadow", 0, 66, 1, [
      [-1, -0.39],
      [1.65, -0.28],
    ]);
    mesh("impostor", (quad) => {
      for (let i = 0; i < 66; i += 3)
        for (let j = 0; j < bays; j += 2)
          quad(
            perimeter(i, j, 1.35),
            perimeter(i + 3, j, 1.35),
            perimeter(i + 3, j + 2, 1.35),
            perimeter(i, j + 2, 1.35),
            j,
            i,
            2,
            3,
          );
    });
    mesh("spine", (quad) => {
      for (let i = 0; i < 66; i++)
        for (let j of [-1, 0])
          quad(
            perimeter(i, j, 2.2),
            perimeter(i + 1, j, 2.2),
            perimeter(i + 1, j + 1, 2.2),
            perimeter(i, j + 1, 2.2),
          );
    });
    mesh("roof", (quad) => {
      for (let j = 0; j < bays; j++)
        quad(perimeter(66, j, 1.86), [34, 275, 0], [34, 275, 0], perimeter(66, j + 1, 1.86));
    });
  } else {
    ring("rail", 1, 65, 1, [
      [1.55, 1.19],
      [1.63, 1.19],
      [1.63, 1.26],
      [1.55, 1.26],
      [1.55, 1.19],
    ]);
    ring("balustrade", 1, 65, 1, [
      [1.56, 0.16],
      [1.56, 1.2],
    ]);
    ring("fascia", 1, 65, 1, [
      [1.96, -0.125],
      [1.96, -0.07],
    ]);
  }
  await d.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(new URL("../../assets/model/" + lod + ".glb", import.meta.url).pathname, d);
}
