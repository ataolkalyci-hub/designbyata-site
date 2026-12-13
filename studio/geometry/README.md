# Independent exterior study

The checked-in GLBs, textures and ES modules run directly on GitHub Pages. The following optional offline tools are only needed to change the artwork. The dimensions and skyline are artistic approximations.

Run Node 24 in an isolated copy of this directory with its relative path to `assets` preserved. The exporter shares `assets/js/profile.js` with the browser so that the instanced windows meet the compressed slab edges.

```sh
npm install --no-save --no-package-lock three@0.170.0 esbuild@0.28.2 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
node export.mjs
```

For the texture atlas, generate the original RGB fields in an empty temporary directory. These commands assume ImageMagick 6 and Basis Universal 1.15 on PATH.

```sh
here=$PWD
out=$here/../../assets/model
cd "$(mktemp -d)"
node "$here/surfaces.mjs"
node "$here/mist.mjs"
for name in curtain tide wind mist
do
  size=512
  if [ "$name" = curtain ]; then size=1024; fi
  convert -size "${size}x${size}" -depth 8 "rgb:$name.rgb" "$name.png"
done
for name in curtain tide wind
do
  basisu -ktx2 -uastc -uastc_level 1 -mipmap -linear "$name.png" -output_file "$out/$name.ktx2"
done
convert "$here/../../assets/media/shore-1280.webp" -resize '1024x360!' sky.png
for name in mist sky
do
  basisu -ktx2 -q 220 -mipmap -linear "$name.png" -output_file "$out/$name.ktx2"
done
cd "$here"
```

The viewer imports one local Three.js r170 module. The add-ons share that module, including the indoor tour. To regenerate the add-on bundle from this directory on Linux, run the following commands and retain the license files in `assets/vendor`.

```sh
dest=../../assets/vendor
node_modules/.bin/esbuild vendor.mjs --bundle --format=esm --external:three --alias:three/examples=./node_modules/three/examples --minify --outfile="$dest/architecture.js"
sed -i 's@from"three"@from"./three.module.min.js"@g' "$dest/architecture.js"
cp node_modules/three/build/three.module.min.js "$dest/"
cp node_modules/three/examples/jsm/libs/basis/basis_transcoder.* "$dest/basis/"
```
