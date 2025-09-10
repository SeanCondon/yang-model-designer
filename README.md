<!--
SPDX-FileCopyrightText: 2022-present Sean Condon
SPDX-License-Identifier: Apache-2.0
-->

# Yang Model Designer

Yang Model Designer (YMD) is a Web based UI that allows viewing and editing of
YANG models in a no-code/zero-code environment. The YANG models are
used in the [Aether Project](https://docs.aetherproject) to drive the
[ROC](https://docs.aetherproject.org/master/intro.html#aether-components)
(Runtime Operational Control) API and GUI.

It comprises:

* an API (backend) [api/README.md](api/README.md)
* a GUI frontend [gui/README.md](gui/README.md)

Both are hosted here together in the same repo, as one will never be deployed without the other.

## Running on Docker
Both can be built and run in Docker

To build the image do:
```bash
make docker-build
```

To run the container do:
```bash
docker run -v <models directory>:/models  -p 8000:80 yang-model-designer:latest
```

> `<models directory>` can be any folder locally on your system or in a config map.
> The folder should have directories (model folders) beneath each, containing a 
> `metedata.yaml` and a `yang` directory with YANG files in it.

> The default models mount point is at `/models` inside the container. This can be overridden with the `MODEL_MOUNT` environment variable.

When using the API the model can be loaded like:

```shell
curl --location --request POST 'http://localhost:8000/model/load?path=/models/<model folder>' \
--header 'Accept: application/json'
```

> This will return the `metedata` and a `context_id` that can be used in subsequent calls to edit the model.

You can access the API Spec at
* http://localhost:8000/redoc

or the GUI directly with 
* http://localhost:8000/gui/

To land on a specific model when deployed on docker, it is necessary to give the modelId as a query parameter
(to get around a quirk in the routing and the loading of static files):
* http://localhost:8000/gui/?modelId=testdevice-1.0.x

## Running in Kubernetes
Yang Model Designer can be run in a Kubernetes Cloud environment using the [Helm Chart](./deployment/helm/yang-model-designer)

This is also available in the Helm Chart Repository oci://z420.coosane.org:5000/seancondon/yang-model-designer

There are various options to mount a "models" folder from a ConfigMap or a PVC -
see [README.md](deployment/helm/yang-model-designer/README.md).

> The default models mount point is at `/models` inside the container. This can be overridden with
> the `MODEL_MOUNT` environment variable.

When deployed the API and UI is exposed on Node Port 31190

You can access the API Spec at
* http://localhost:8000/redoc

or the GUI directly with
* http://localhost:31190/gui/

To land on a specific model when deployed on docker, it is necessary to give the modelId as a query parameter
(to get around a quirk in the routing and the loading of static files):
* http://localhost:31190/gui/?modelId=testdevice-1.0.x

## Running locally

The application can be run locally in a Python VirtualEnv. For the GUI to build you will need to
have [NodeJS LTS](https://nodejs.org/en/download/) installed locally.
```bash
cd gui
npm install
npm run build
cd ../api
MODEL_MOUNT=../deployment/helm/yang-model-designer/test-models poetry run uvicorn main:app --reload
```

and accessed in the same way at localhost:8000.

> Changes in the backend code will be reflected in the API immediately.
>
> The default models mount point is at `/models` inside the container. This can be overridden with the `MODEL_MOUNT` environment variable.

During development the GUI can (simultaneously in another terminal) be run in development mode using:
```bash
cd gui
npm run start
```

The GUI run from here can be accessed at localhost:3000, and will refer back to the API at localhost:8000.

> Changes in the GUI code will be reflected immediately
