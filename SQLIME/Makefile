SITE := *.html *.db css img js
PORT ?= 8000
.PHONY: build serve clean
build:
	rm -rf build
	mkdir -p build
	cp -R $(SITE) build/
	cp LICENSE README.md build/
	touch build/.nojekyll
serve:
	python3 -m http.server $(PORT)
clean:
	rm -rf build
