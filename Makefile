.PHONY: all package-stage run clean

all: old-reddit-enhanced.zip

package-stage: manifest.json rules.json src/ modules/ img/ _locales/ LICENSE.txt scripts/build-package.js
	node scripts/build-package.js --stage-dir build/package

old-reddit-enhanced.zip: package-stage scripts/check-package.js
	node scripts/build-package.js --stage-dir build/package --zip old-reddit-enhanced.zip
	node scripts/check-package.js --stage-dir build/package --zip old-reddit-enhanced.zip

run:
	npx web-ext run

clean:
	rm -rf build *.zip
