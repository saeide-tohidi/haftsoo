# Static site: nginx serves the project folder as-is.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
# Drop nginx's stock pages (its default index.html would otherwise appear at /index.html).
RUN rm -f /usr/share/nginx/html/index.html /usr/share/nginx/html/50x.html
COPY assets /usr/share/nginx/html/assets
COPY courses /usr/share/nginx/html/courses
COPY general /usr/share/nginx/html/general
# Enamad domain verification file, served at /69091694.txt (empty).
COPY 69091694.txt /usr/share/nginx/html/69091694.txt

EXPOSE 80
