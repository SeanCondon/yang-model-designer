<!--
SPDX-FileCopyrightText: 2022-present Sean Condon

SPDX-License-Identifier: Apache-2.0
-->

## Yang Model Designer Helm Chart

Provides a [Helm](https://helm.sh) chart for deploying the Yang Model Designer
on [Kubernetes](https://kubernetes.io).
The VMD provides a no-code environment for creating ROC models.

## Configuration

Refer to the comments inside the values.yaml file.

### Test models

By default the VMD is populated with some test models.  To disable this behavior:

```yaml
testmodels:
  enabled: false
```

### Persistent Volumes

The VMD stores the models the user creates in `/models`.
By default the models in `/models` are not saved to persistent storage.
To create a new PV and PVC using the default StorageClass, and mount it onto
`/models` in the VMD pod:

```yaml
persistentVolume:
  enabled: true
```

To mount the root of an existing PVC onto `/models`:

```yaml
persistentVolume:
  enabled: true
  existingClaim: "my-existing-pvc"
```

To create a new PVC but bind it to an existing PV:

```yaml
persistentVolume:
  enabled: true
  volumeName: "my-existing-pv"
```

See the comments in the values.yaml file for more options.
