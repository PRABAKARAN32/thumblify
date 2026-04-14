FROM alpine:3.23@sha256:25109184c71bdad752c8312a8623239686a9a2071e8825f20acb8f2198c3f659

RUN apk add --no-cache curl bash

# Install kubectl
RUN curl -LO "https://dl.k8s.io/release/v1.29.0/bin/linux/amd64/kubectl" \
 && chmod +x kubectl \
 && mv kubectl /usr/local/bin/

# Install helm
RUN curl https://get.helm.sh/helm-v3.14.0-linux-amd64.tar.gz | tar xz \
 && mv linux-amd64/helm /usr/local/bin/

CMD ["/bin/sh"]