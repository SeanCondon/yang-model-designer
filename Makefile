# SPDX-FileCopyrightText: (C) 2022 Sean Condon
# SPDX-License-Identifier: Apache-2.0

SHELL 			  		= bash -e -o pipefail
KIND_CLUSTER_NAME 		?= kind
DOCKER_USER       		?=
DOCKER_PASSWORD   		?=

DOCKER_TAG                      ?= latest
DOCKER_REPOSITORY               ?= seancondon/
DOCKER_REGISTRY                 ?= "z420.coosane.org:5000/"

PLATFORM ?= --platform linux/x86_64

.PHONY: models

help: # @HELP Print the command options
	@echo
	@echo -e "\033[0;31m    Yang Model Designer \033[0m"
	@echo
	@grep -E '^.*: .* *# *@HELP' $(MAKEFILE_LIST) \
    | sort \
    | awk ' \
        BEGIN {FS = ": .* *# *@HELP"}; \
        {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}; \

# Create the virtualenv with python tools installed
VENV_NAME = venv

$(VENV_NAME): requirements.txt
	python3 -m venv $@ ;\
	. ./$@/bin/activate ; set -u ;\
	python -m pip install --upgrade pip;\
	python -m pip install -r requirements.txt
	@echo "To enter virtualenv, run 'source $@/bin/activate'"

PHONY: all
all: lint test security

# Maintenance and lint targets
lint: api-lint gui-lint yamllint hadolint ## @HELP Run all lint checks

license: $(VENV_NAME) ## Check licensing with the reuse tool
	. ./$@/bin/activate ; set -u ;\
	reuse --version ;\
	reuse --root . lint

api-lint:
	poetry -C api run pyflakes api/main.py api/routers/

yamllint: $(VENV_NAME) ## @HELP Lint YAML files
	. ./$(VENV_NAME)/bin/activate ; set -u ;\
	yamllint .

hadolint:  ## @HELP Lint Dockerfile with Hadolint
	hadolint deployment/Dockerfile

api-test: gui/build
	pushd api && poetry run coverage run --source=. -m pytest . && popd
	pushd api && poetry -C api run coverage report -m && popd

gui/build:
	pushd gui && npm run build && popd

gui-lint:
	cd gui && npm run lint && cd ..

gui-test: gui-lint
	cd gui && CI=true npm run test && cd ..

test: api-lint api-test gui-test

security: trivy-fs

trivy-fs:
	trivy fs . --severity HIGH,CRITICAL

docker-build: ## @HELP Build the ROC-gui docker container
	docker build ${PLATFORM} \
	  -t yang-model-designer:${DOCKER_TAG} \
	  -f deployment/Dockerfile .
	docker tag yang-model-designer:${DOCKER_TAG} ${DOCKER_REGISTRY}${DOCKER_REPOSITORY}yang-model-designer:${DOCKER_TAG}

docker-push: ## @HELP Push the docker container to a registry
	docker push ${DOCKER_REGISTRY}${DOCKER_REPOSITORY}yang-model-designer:${DOCKER_TAG}

clean: ## @HELP clean all temporary artefacts
	rm -rf gui/node_modules gui/build api/__pycache__ venv .coverage
