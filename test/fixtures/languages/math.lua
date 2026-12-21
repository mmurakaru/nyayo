local function add(left, right)
  return left + right
end

function positive(value)
  return value > 0
end

return { add = add }
