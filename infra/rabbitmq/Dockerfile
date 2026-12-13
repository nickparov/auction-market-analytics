FROM rabbitmq:3.13-management-alpine
# Bake prometheus into the image so we do not bind-mount enabled_plugins at runtime
# (a host mount can stall broker boot / break the healthcheck CLI).
RUN rabbitmq-plugins enable --offline rabbitmq_prometheus
