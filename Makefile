.PHONY: all package-stage package-stage-firefox firefox run clean

all: old-reddit-enhanced.zip

package-stage: manifest.json rules.json src/ modules/ img/ _locales/ LICENSE.txt scripts/build-package.js
	node scripts/build-package.js --target chrome --stage-dir build/package

package-stage-firefox: manifest.json rules.json src/ modules/ img/ _locales/ LICENSE.txt scripts/build-package.js
	node scripts/build-package.js --target firefox --stage-dir build/package-firefox

old-reddit-enhanced.zip: package-stage scripts/check-package.js scripts/zip-utils.js
	node scripts/build-package.js --target chrome --stage-dir build/package --zip old-reddit-enhanced.zip
	node scripts/check-package.js --stage-dir build/package --zip old-reddit-enhanced.zip

old-reddit-enhanced-firefox.zip: package-stage-firefox scripts/check-package.js scripts/zip-utils.js
	node scripts/build-package.js --target firefox --stage-dir build/package-firefox --zip old-reddit-enhanced-firefox.zip
	node scripts/check-package.js --stage-dir build/package-firefox --zip old-reddit-enhanced-firefox.zip

firefox: old-reddit-enhanced-firefox.zip

run:
	npx web-ext run

clean:
	rm -rf build *.zip
