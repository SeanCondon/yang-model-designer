<!--
SPDX-FileCopyrightText: 2022-present Sean Condon

SPDX-License-Identifier: Apache-2.0
-->

## nginx sample config
This demonstrates how to use nginx as a reverse proxy in front of Yang Model Designer

Deploy with
```bash
kubectl create namespace ymdns
helm -n ymdns install ymd ./yang-model-designer --set rootpath=/ymd --set service.type=ClusterIP --set service.nodePort=
helm -n ymdns install nginx bitnami/nginx -f nginx/values.yaml
```

You can then see the OpenaPI spec at:

http://localhost:31180/ymd/redoc

and the GUI at

http://localhost:31180/ymd/gui
