# Scripts to compile and package the extension
#
# Run `just install` to locally install the extension

NAME := "media-control@baptiste.lol"

# Package into a .zip file
package: clean
    pnpm run build
    cp metadata.json dist/
    cd dist && zip ../{{NAME}}.zip -9r .

# Locally install the extension
install: package
	gnome-extensions install --force {{NAME}}.zip

# Lint with Shexli
lint:
    uvx shexli {{NAME}}.zip

# Clean compilation files
clean:
    rm -rf dist/ {{NAME}}.zip
