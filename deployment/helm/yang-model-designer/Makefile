# SPDX-FileCopyrightText: (C) 2022 Sean Condon
# SPDX-License-Identifier: Apache-2.0

SHELL 			  		= bash -e -o pipefail

archive-models:
	echo "# SPDX-FileCopyrightText: (C) 2022 Sean Condon" > templates/test-models.yaml
	echo "# SPDX-License-Identifier: Apache-2.0" >> templates/test-models.yaml
	echo "# Regenerate with 'make archive-models'" >> templates/test-models.yaml
	cd test-models && tar -czvf test-models.tgz * && cd ..
	kubectl create configmap test-models \
	--from-file=test-models/test-models.tgz \
	--dry-run=client \
	-o yaml >> templates/test-models.yaml

