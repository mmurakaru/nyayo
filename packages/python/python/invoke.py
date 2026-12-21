import asyncio
import contextlib
import inspect
import json
import sys


def safe_integer(text):
    number = int(text)
    if abs(number) > 2**53 - 1:
        raise ValueError("Integer exceeds the JavaScript safe range.")
    return number


def invoke(request):
    namespace = {"__name__": "nyayo"}
    exec(compile(request["source"], "<nyayo>", "exec"), namespace)
    result = namespace[request["name"]](*request["parameters"])
    if inspect.isawaitable(result):
        return asyncio.run(result)
    return result


with contextlib.redirect_stdout(sys.stderr):
    result = invoke(json.load(sys.stdin, parse_int=safe_integer))
output = json.dumps(result, allow_nan=False)
json.loads(output, parse_int=safe_integer)
print(output)
