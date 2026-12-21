import ast
import json
import sys


SCALARS = {"int": "number", "float": "number", "str": "string", "bool": "boolean"}


def annotation(node):
    if isinstance(node, ast.Name) and node.id in SCALARS:
        return SCALARS[node.id]
    if isinstance(node, ast.Constant) and node.value is None:
        return "null"
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.BitOr):
        return f"{annotation(node.left)} | {annotation(node.right)}"
    if isinstance(node, ast.Subscript) and isinstance(node.value, ast.Name):
        if node.value.id == "list":
            return f"Array<{annotation(node.slice)}>"
        if node.value.id == "dict" and isinstance(node.slice, ast.Tuple):
            key, value = node.slice.elts
            if annotation(key) == "string":
                return f"Record<string, {annotation(value)}>"
    raise ValueError("Expected int, float, str, bool, None, list, dict[str, T] or a union.")


def signature(function):
    arguments = function.args
    if arguments.vararg or arguments.kwarg or arguments.kwonlyargs or function.decorator_list:
        raise ValueError("Expected an undecorated function with positional parameters.")
    parameters = arguments.posonlyargs + arguments.args
    return {
        "name": function.name,
        "parameters": [annotation(parameter.annotation) for parameter in parameters],
        "required": len(parameters) - len(arguments.defaults),
        "result": annotation(function.returns),
    }


def inspect_source(source):
    try:
        tree = ast.parse(source)
    except SyntaxError as error:
        return {"message": error.msg, "line": error.lineno or 1}
    functions = {}
    for node in tree.body:
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        if node.name.startswith("_"):
            continue
        try:
            functions[node.name] = signature(node)
        except ValueError as error:
            return {"message": f"{node.name}: {error}", "line": node.lineno}
    return list(functions.values())


print(json.dumps(inspect_source(sys.stdin.read())))
