FROM python:3.10-slim

WORKDIR /app
COPY app /app/app
COPY requirements.txt /app/requirements.txt

RUN apt-get update && apt-get install -y build-essential libgdal-dev curl
RUN pip install --upgrade pip
RUN pip install -r requirements.txt

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
